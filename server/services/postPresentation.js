import Like from '../models/Like.js'
import Repost from '../models/Repost.js'
import { presentPost } from '../utils/serializers.js'

export async function presentPostsWithStats(posts, viewerId) {
  if (!posts.length) return []

  const ids = posts.map((post) => post._id)
  const [likeCounts, repostCounts, likedPosts, repostedPosts] = await Promise.all([
    Like.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    Repost.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    Like.find({ post: { $in: ids }, user: viewerId }).select('post').lean(),
    Repost.find({ post: { $in: ids }, user: viewerId }).select('post').lean(),
  ])
  const likesByPost = new Map(
    likeCounts.map((entry) => [entry._id.toString(), entry.count]),
  )
  const repostsByPost = new Map(
    repostCounts.map((entry) => [entry._id.toString(), entry.count]),
  )
  const likedIds = new Set(likedPosts.map((entry) => entry.post.toString()))
  const repostedIds = new Set(repostedPosts.map((entry) => entry.post.toString()))

  return posts.map((post) => {
    const id = post._id.toString()
    return presentPost(post, {
      likesCount: likesByPost.get(id) || 0,
      repostsCount: repostsByPost.get(id) || 0,
      isLiked: likedIds.has(id),
      isReposted: repostedIds.has(id),
    })
  })
}

export async function presentPostWithStats(post, viewerId) {
  const [likeCount, repostCount, liked, reposted] = await Promise.all([
    Like.countDocuments({ post: post._id }),
    Repost.countDocuments({ post: post._id }),
    Like.exists({ post: post._id, user: viewerId }),
    Repost.exists({ post: post._id, user: viewerId }),
  ])

  return presentPost(post, {
    likesCount: likeCount,
    repostsCount: repostCount,
    isLiked: Boolean(liked),
    isReposted: Boolean(reposted),
  })
}
