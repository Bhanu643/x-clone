import Post from '../models/Post.js'
import User from '../models/User.js'
import { getPagination } from '../utils/pagination.js'
import { presentPostsWithStats } from '../services/postPresentation.js'
import { presentUsersWithStats } from '../services/userPresentation.js'

const authorProjection = 'username displayName avatarUrl'

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function search(request, response) {
  const query = String(request.query.q || '').trim().slice(0, 100)
  const type = ['all', 'users', 'posts', 'hashtags'].includes(request.query.type)
    ? request.query.type
    : 'all'
  const { page, limit, skip } = getPagination(request.query)

  if (!query) {
    return response.json({
      users: [],
      posts: [],
      pagination: { page, limit, hasMore: false },
    })
  }

  const searchTerm = type === 'hashtags' ? query.replace(/^#/, '') : query
  const escaped = escapeRegex(searchTerm)
  const userFilter = { $or: [{ username: new RegExp(escaped, 'i') }, { displayName: new RegExp(escaped, 'i') }] }
  const postPattern =
    type === 'hashtags'
      ? new RegExp(`(^|\\s)#${escaped}(?:\\b|$)`, 'i')
      : new RegExp(escaped, 'i')
  const postFilter = { content: postPattern }
  const includeUsers = type === 'all' || type === 'users'
  const includePosts = type === 'all' || type === 'posts' || type === 'hashtags'

  const [users, userCount, posts, postCount] = await Promise.all([
    includeUsers
      ? User.find(userFilter).sort({ username: 1 }).skip(skip).limit(limit)
      : [],
    includeUsers ? User.countDocuments(userFilter) : 0,
    includePosts
      ? Post.find(postFilter)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .populate('author', authorProjection)
      : [],
    includePosts ? Post.countDocuments(postFilter) : 0,
  ])

  response.json({
    users: await presentUsersWithStats(users, request.user._id),
    posts: await presentPostsWithStats(posts, request.user._id),
    pagination: {
      page,
      limit,
      hasMore:
        (includeUsers && skip + users.length < userCount) ||
        (includePosts && skip + posts.length < postCount),
    },
  })
}

export async function getTrending(_request, response) {
  const recentPosts = await Post.find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .select('content')
    .lean()
  const counts = new Map()

  for (const post of recentPosts) {
    const seenInPost = new Set()
    for (const match of post.content.matchAll(/#([\p{L}\p{N}_]+)/gu)) {
      const tag = match[1].toLowerCase()
      if (seenInPost.has(tag)) continue
      seenInPost.add(tag)
      counts.set(tag, (counts.get(tag) || 0) + 1)
    }
  }

  const trends = [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 10)
    .map(([tag, postCount]) => ({ tag, postCount }))

  response.json({ trends })
}
