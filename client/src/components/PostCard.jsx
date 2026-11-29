import { Heart, MessageCircle, Repeat2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatRelativeDate } from '../utils/formatDate'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'
import Avatar from './Avatar'
import { EmptyState, ErrorMessage, LoadingState } from './Feedback'

export default function PostCard({ post, onPostUpdate, onDelete }) {
  const { user } = useAuth()
  const [postOverride, setPostOverride] = useState(null)
  const [comments, setComments] = useState([])
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentCount, setCommentCount] = useState(post.commentCount || 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const currentPost = postOverride?.id === post.id ? postOverride : post

  async function toggleReaction(type) {
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post(`/posts/${currentPost.id}/${type}`)
      setPostOverride(data.post)
      onPostUpdate?.(data.post)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function toggleComments() {
    const nextOpen = !commentsOpen
    setCommentsOpen(nextOpen)
    if (!nextOpen || commentsLoaded) return

    setBusy(true)
    setError('')
    try {
      const { data } = await api.get(`/posts/${currentPost.id}/comments`)
      setComments(data.comments)
      setCommentCount(data.total)
      setCommentsLoaded(true)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function submitComment(event) {
    event.preventDefault()
    if (!commentText.trim()) return
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post(`/posts/${currentPost.id}/comments`, {
        content: commentText,
      })
      setComments((current) => [...current, data.comment])
      setCommentCount((count) => count + 1)
      setCommentText('')
      setCommentsLoaded(true)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function deleteThisPost() {
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    setBusy(true)
    setError('')
    try {
      await api.delete(`/posts/${currentPost.id}`)
      onDelete?.(currentPost.id)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
      setBusy(false)
    }
  }

  const author = currentPost.author
  const isOwner = author?.id === user.id || author?._id === user.id

  return (
    <article className="post-card">
      {currentPost.isReposted && <p className="post-repost-label"><Repeat2 size={14} /> You reposted</p>}
      <div className="post-card__body">
        <Link to={`/profile/${author?.username}`} className="post-avatar-link">
          <Avatar user={author} />
        </Link>
        <div className="post-card__content">
          <div className="post-card__meta">
            <Link to={`/profile/${author?.username}`} className="post-author">
              <strong>{author?.displayName || 'User'}</strong>
              <span>@{author?.username || 'unknown'}</span>
            </Link>
            <time dateTime={currentPost.createdAt}>{formatRelativeDate(currentPost.createdAt)}</time>
            {isOwner && (
              <button
                type="button"
                className="icon-button post-delete"
                onClick={deleteThisPost}
                disabled={busy}
                aria-label="Delete post"
                title="Delete post"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          {currentPost.content && <p className="post-text">{currentPost.content}</p>}
          {currentPost.imageUrl && (
            <img className="post-image" src={currentPost.imageUrl} alt="Post attachment" loading="lazy" />
          )}
          <div className="post-actions">
            <button type="button" className="post-action" onClick={toggleComments} aria-expanded={commentsOpen} aria-label={`Comments, ${commentCount}`}>
              <MessageCircle size={18} />
              <span>{commentCount || ''}</span>
            </button>
            <button
              type="button"
              className={`post-action${currentPost.isReposted ? ' is-reposted' : ''}`}
              onClick={() => toggleReaction('repost')}
              disabled={busy}
              aria-pressed={currentPost.isReposted}
              aria-label={`Repost, ${currentPost.repostsCount}`}
            >
              <Repeat2 size={18} />
              <span>{currentPost.repostsCount || ''}</span>
            </button>
            <button
              type="button"
              className={`post-action${currentPost.isLiked ? ' is-liked' : ''}`}
              onClick={() => toggleReaction('like')}
              disabled={busy}
              aria-pressed={currentPost.isLiked}
              aria-label={`Like, ${currentPost.likesCount}`}
            >
              <Heart size={18} fill={currentPost.isLiked ? 'currentColor' : 'none'} />
              <span>{currentPost.likesCount || ''}</span>
            </button>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          {commentsOpen && (
            <div className="comments-panel">
              {busy && !commentsLoaded ? (
                <LoadingState label="Loading replies…" />
              ) : comments.length ? (
                <ul className="comment-list">
                  {comments.map((comment) => (
                    <li key={comment.id} className="comment-item">
                      <Avatar user={comment.author} size="tiny" />
                      <div>
                        <Link to={`/profile/${comment.author.username}`}>
                          <strong>{comment.author.displayName}</strong> <span className="muted">@{comment.author.username}</span>
                        </Link>
                        <p>{comment.content}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No replies yet">Start the conversation.</EmptyState>
              )}
              <form className="comment-form" onSubmit={submitComment}>
                <label className="visually-hidden" htmlFor={`comment-${currentPost.id}`}>Write a reply</label>
                <input
                  id={`comment-${currentPost.id}`}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Post your reply"
                  maxLength={280}
                  required
                />
                <button className="button button--primary button--small" disabled={busy || !commentText.trim()}>
                  Reply
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
