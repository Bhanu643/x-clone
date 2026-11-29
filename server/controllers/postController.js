import mongoose from 'mongoose'
import Comment from '../models/Comment.js'
import Like from '../models/Like.js'
import Notification from '../models/Notification.js'
import Post from '../models/Post.js'
import Repost from '../models/Repost.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { getPagination } from '../utils/pagination.js'
import { presentPost, presentUser } from '../utils/serializers.js'
import {
  presentPostWithStats,
  presentPostsWithStats,
} from '../services/postPresentation.js'

const authorProjection = 'username displayName avatarUrl'

export async function getPosts(request, response) {
  const { page, limit, skip } = getPagination(request.query)
  const filter = {}

  if (request.query.author) {
    const author = await User.findOne({
      username: String(request.query.author).toLowerCase(),
    }).select('_id')
    if (!author) {
      return response.json({ posts: [], pagination: { page, limit, hasMore: false } })
    }
    filter.author = author._id
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', authorProjection),
    Post.countDocuments(filter),
  ])

  response.json({
    posts: await presentPostsWithStats(posts, request.user._id),
    pagination: { page, limit, hasMore: skip + posts.length < total },
  })
}

export async function createPost(request, response) {
  const post = await Post.create({ ...request.body, author: request.user._id })
  await post.populate('author', authorProjection)
  response.status(201).json({ post: presentPost(post) })
}

export async function getPost(request, response) {
  if (!mongoose.isValidObjectId(request.params.postId)) {
    throw new AppError(404, 'Post not found.')
  }
  const post = await Post.findById(request.params.postId).populate(
    'author',
    authorProjection,
  )
  if (!post) throw new AppError(404, 'Post not found.')
  response.json({ post: await presentPostWithStats(post, request.user._id) })
}

export async function deletePost(request, response) {
  if (!mongoose.isValidObjectId(request.params.postId)) {
    throw new AppError(404, 'Post not found.')
  }

  const post = await Post.findOne({
    _id: request.params.postId,
    author: request.user._id,
  })
  if (!post) throw new AppError(404, 'Post not found.')

  await Promise.all([
    post.deleteOne(),
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    Repost.deleteMany({ post: post._id }),
    Notification.deleteMany({ post: post._id }),
  ])
  response.status(204).end()
}

async function getPostForAction(postId) {
  if (!mongoose.isValidObjectId(postId)) throw new AppError(404, 'Post not found.')
  const post = await Post.findById(postId)
  if (!post) throw new AppError(404, 'Post not found.')
  return post
}

async function togglePostReaction(request, response, ReactionModel, type) {
  const post = await getPostForAction(request.params.postId)
  const actorId = request.user._id
  const ownerId = post.author
  const removed = await ReactionModel.findOneAndDelete({ post: post._id, user: actorId })
  let isActive = false

  if (!removed) {
    try {
      await ReactionModel.create({ post: post._id, user: actorId })
      isActive = true
    } catch (error) {
      if (error.code !== 11000) throw error
      isActive = true
    }
  }

  if (ownerId.toString() !== actorId.toString()) {
    if (isActive) {
      await Notification.create({
        recipient: ownerId,
        sender: actorId,
        type,
        post: post._id,
      })
    } else {
      await Notification.deleteMany({
        recipient: ownerId,
        sender: actorId,
        type,
        post: post._id,
      })
    }
  }

  const updatedPost = await Post.findById(post._id).populate('author', authorProjection)
  response.json({ post: await presentPostWithStats(updatedPost, actorId) })
}

export function toggleLike(request, response) {
  return togglePostReaction(request, response, Like, 'like')
}

export function toggleRepost(request, response) {
  return togglePostReaction(request, response, Repost, 'repost')
}

export async function getComments(request, response) {
  const post = await getPostForAction(request.params.postId)
  const { page, limit, skip } = getPagination(request.query)
  const [comments, total] = await Promise.all([
    Comment.find({ post: post._id })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('author', authorProjection),
    Comment.countDocuments({ post: post._id }),
  ])

  response.json({
    comments: comments.map((comment) => ({
      id: comment._id.toString(),
      postId: comment.post.toString(),
      author: presentUser(comment.author),
      content: comment.content,
      createdAt: comment.createdAt,
    })),
    total,
    pagination: { page, limit, hasMore: skip + comments.length < total },
  })
}

export async function createComment(request, response) {
  const post = await getPostForAction(request.params.postId)
  const comment = await Comment.create({
    post: post._id,
    author: request.user._id,
    content: request.body.content,
  })
  await comment.populate('author', authorProjection)
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } })

  if (post.author.toString() !== request.user._id.toString()) {
    await Notification.create({
      recipient: post.author,
      sender: request.user._id,
      type: 'comment',
      post: post._id,
    })
  }

  response.status(201).json({
    comment: {
      id: comment._id.toString(),
      postId: post._id.toString(),
      author: presentUser(comment.author),
      content: comment.content,
      createdAt: comment.createdAt,
    },
  })
}
