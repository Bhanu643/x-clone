import Follow from '../models/Follow.js'
import { presentUser } from '../utils/serializers.js'

export async function presentUserWithStats(user, viewerId) {
  const [followersCount, followingCount, viewerFollows] = await Promise.all([
    Follow.countDocuments({ following: user._id }),
    Follow.countDocuments({ follower: user._id }),
    viewerId
      ? Follow.exists({ follower: viewerId, following: user._id })
      : Promise.resolve(false),
  ])

  return presentUser(user, {
    followersCount,
    followingCount,
    isFollowing: Boolean(viewerFollows),
  })
}

export async function presentUsersWithStats(users, viewerId) {
  if (!users.length) return []

  const ids = users.map((user) => user._id)
  const [followerCounts, followingCounts, viewerFollows] = await Promise.all([
    Follow.aggregate([
      { $match: { following: { $in: ids } } },
      { $group: { _id: '$following', count: { $sum: 1 } } },
    ]),
    Follow.aggregate([
      { $match: { follower: { $in: ids } } },
      { $group: { _id: '$follower', count: { $sum: 1 } } },
    ]),
    viewerId
      ? Follow.find({ follower: viewerId, following: { $in: ids } })
          .select('following')
          .lean()
      : Promise.resolve([]),
  ])
  const followersByUser = new Map(
    followerCounts.map((entry) => [entry._id.toString(), entry.count]),
  )
  const followingByUser = new Map(
    followingCounts.map((entry) => [entry._id.toString(), entry.count]),
  )
  const followedIds = new Set(viewerFollows.map((entry) => entry.following.toString()))

  return users.map((user) => {
    const id = user._id.toString()
    return presentUser(user, {
      followersCount: followersByUser.get(id) || 0,
      followingCount: followingByUser.get(id) || 0,
      isFollowing: followedIds.has(id),
    })
  })
}
