import mongoose from 'mongoose'
import Follow from '../models/Follow.js'
import Notification from '../models/Notification.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { getPagination } from '../utils/pagination.js'
import { presentUserWithStats, presentUsersWithStats } from '../services/userPresentation.js'

export async function getUserProfile(request, response) {
  const user = await User.findOne({ username: request.params.username.toLowerCase() })
  if (!user) throw new AppError(404, 'User not found.')
  response.json({ user: await presentUserWithStats(user, request.user._id) })
}

export async function updateProfile(request, response) {
  const user = await User.findByIdAndUpdate(
    request.user._id,
    { $set: request.body },
    { new: true, runValidators: true },
  )
  response.json({ user: await presentUserWithStats(user, request.user._id) })
}

export async function toggleFollow(request, response) {
  const { userId } = request.params
  if (!mongoose.isValidObjectId(userId)) throw new AppError(404, 'User not found.')
  if (new mongoose.Types.ObjectId(userId).equals(request.user._id)) {
    throw new AppError(400, 'You cannot follow yourself.')
  }

  const target = await User.findById(userId)
  if (!target) throw new AppError(404, 'User not found.')

  const relationship = { follower: request.user._id, following: target._id }
  const alreadyFollowing = await Follow.exists(relationship)

  if (alreadyFollowing) {
    await Follow.deleteOne(relationship)
  } else {
    try {
      await Follow.create(relationship)
      await Notification.create({
        recipient: target._id,
        sender: request.user._id,
        type: 'follow',
      })
    } catch (error) {
      if (error.code !== 11000) throw error
    }
  }

  const updatedTarget = await User.findById(target._id)
  response.json({
    following: !alreadyFollowing,
    user: await presentUserWithStats(updatedTarget, request.user._id),
  })
}

async function getRelatedUsers(request, response, relationship) {
  const user = await User.findOne({
    username: request.params.username.toLowerCase(),
  }).select('_id').lean()
  if (!user) throw new AppError(404, 'User not found.')

  const { page, limit, skip } = getPagination(request.query)
  const field = relationship === 'followers' ? 'follower' : 'following'
  const reference = relationship === 'followers' ? 'follower' : 'following'
  const filter = relationship === 'followers'
    ? { following: user._id }
    : { follower: user._id }
  const [relationships, total] = await Promise.all([
    Follow.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(field, 'username displayName bio avatarUrl coverImageUrl createdAt'),
    Follow.countDocuments(filter),
  ])
  const users = relationships.map((item) => item[reference]).filter(Boolean)

  response.json({
    users: await presentUsersWithStats(users, request.user._id),
    pagination: { page, limit, hasMore: skip + users.length < total },
  })
}

export function getFollowers(request, response) {
  return getRelatedUsers(request, response, 'followers')
}

export function getFollowing(request, response) {
  return getRelatedUsers(request, response, 'following')
}

export async function getSuggestions(request, response) {
  const follows = await Follow.find({ follower: request.user._id })
    .select('following')
    .lean()
  const excludedIds = [request.user._id, ...follows.map((follow) => follow.following)]
  const users = await User.find({ _id: { $nin: excludedIds } })
    .sort({ createdAt: -1 })
    .limit(5)
  response.json({ users: await presentUsersWithStats(users, request.user._id) })
}
