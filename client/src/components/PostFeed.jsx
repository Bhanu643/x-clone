import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../services/api'
import PostCard from './PostCard'
import PostSkeleton from './PostSkeleton'
import { EmptyState, ErrorMessage } from './Feedback'

export default function PostFeed({ author }) {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loadedKey, setLoadedKey] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const listKey = author || '__home__'
  const loading = loadedKey !== listKey

  useEffect(() => {
    let active = true
    api
      .get('/posts', { params: { page: 1, limit: 20, ...(author ? { author } : {}) } })
      .then(({ data }) => {
        if (!active) return
        setPosts(data.posts)
        setPage(1)
        setHasMore(data.pagination.hasMore)
        setError('')
        setLoadedKey(listKey)
      })
      .catch((requestError) => {
        if (!active) return
        setError(getErrorMessage(requestError, 'Could not load posts.'))
        setLoadedKey(listKey)
      })
    return () => { active = false }
  }, [author, listKey])

  async function loadMore() {
    setLoadingMore(true)
    try {
      const { data } = await api.get('/posts', {
        params: { page: page + 1, limit: 20, ...(author ? { author } : {}) },
      })
      setPosts((current) => [...current, ...data.posts])
      setPage((current) => current + 1)
      setHasMore(data.pagination.hasMore)
      setError('')
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load more posts.'))
    } finally {
      setLoadingMore(false)
    }
  }

  function updatePost(updatedPost) {
    setPosts((current) =>
      current.map((post) => (post.id === updatedPost.id ? updatedPost : post)),
    )
  }

  function removePost(postId) {
    setPosts((current) => current.filter((post) => post.id !== postId))
  }

  if (loading) {
    return (
      <div aria-label="Loading posts" role="status">
        <PostSkeleton />
        <PostSkeleton />
        <PostSkeleton />
      </div>
    )
  }

  return (
    <section className="post-feed" aria-label="Posts">
      <ErrorMessage>{error}</ErrorMessage>
      {!posts.length && !error ? (
        <EmptyState title={author ? 'No posts yet' : 'Your timeline is quiet'}>
          {author ? 'Posts from this profile will appear here.' : 'Be the first to share something.'}
        </EmptyState>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onPostUpdate={updatePost}
            onDelete={removePost}
          />
        ))
      )}
      {hasMore && (
        <button
          className="button button--secondary load-more"
          onClick={loadMore}
          disabled={loadingMore}
        >
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </section>
  )
}
