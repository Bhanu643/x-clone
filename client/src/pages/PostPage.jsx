import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import PostCard from '../components/PostCard'
import { ErrorMessage, LoadingState } from '../components/Feedback'
import api, { getErrorMessage } from '../services/api'

export default function PostPage() {
  const { postId } = useParams()
  const [post, setPost] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get(`/posts/${postId}`)
      .then(({ data }) => { if (active) setPost(data.post) })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Could not load this post.')) })
    return () => { active = false }
  }, [postId])

  if (error) return <div className="page-padding"><ErrorMessage>{error}</ErrorMessage></div>
  if (!post) return <LoadingState label="Loading post…" />

  return (
    <>
      <header className="page-header"><Link className="back-link" to="/home">‹</Link><h1>Post</h1></header>
      <PostCard post={post} />
    </>
  )
}
