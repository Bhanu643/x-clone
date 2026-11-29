export function presentUser(user, stats = {}) {
  const userObject = typeof user.toObject === 'function' ? user.toObject() : user

  return {
    id: userObject._id.toString(),
    username: userObject.username,
    displayName: userObject.displayName,
    bio: userObject.bio,
    avatarUrl: userObject.avatarUrl,
    coverImageUrl: userObject.coverImageUrl,
    followersCount: stats.followersCount,
    followingCount: stats.followingCount,
    isFollowing: stats.isFollowing,
    createdAt: userObject.createdAt,
  }
}

export function presentPost(post, stats = {}) {
  const postObject = typeof post.toObject === 'function' ? post.toObject() : post

  return {
    id: postObject._id.toString(),
    author: postObject.author,
    content: postObject.content,
    imageUrl: postObject.imageUrl,
    commentCount: postObject.commentCount,
    likesCount: stats.likesCount ?? 0,
    repostsCount: stats.repostsCount ?? 0,
    isLiked: stats.isLiked ?? false,
    isReposted: stats.isReposted ?? false,
    createdAt: postObject.createdAt,
  }
}
