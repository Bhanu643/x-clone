import { ImagePlus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import Avatar from './Avatar'
import { ErrorMessage } from './Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

export default function PostComposer({ onCreated }) {
  const { user } = useAuth()
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef(null)

  async function uploadImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')
    setUploading(true)
    const formData = new FormData()
    formData.append('image', file)

    try {
      const { data } = await api.post('/uploads/images', formData)
      setImageUrl(data.imageUrl)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Image upload failed.'))
    } finally {
      setUploading(false)
    }
  }

  async function submitPost(event) {
    event.preventDefault()
    if (!content.trim() && !imageUrl) return

    setError('')
    setSubmitting(true)
    try {
      const { data } = await api.post('/posts', { content, imageUrl })
      setContent('')
      setImageUrl('')
      onCreated(data.post)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not publish your post.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="composer" id="compose" onSubmit={submitPost}>
      <Avatar user={user} />
      <div className="composer__body">
        <label className="visually-hidden" htmlFor="post-content">Write a post</label>
        <textarea
          id="post-content"
          placeholder="What is happening?"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={280}
          rows={3}
        />
        {imageUrl && (
          <div className="composer-image">
            <img src={imageUrl} alt="Attached to your post" />
            <button type="button" className="icon-button composer-image__remove" onClick={() => setImageUrl('')} aria-label="Remove attached image">
              <X size={18} />
            </button>
          </div>
        )}
        <ErrorMessage>{error}</ErrorMessage>
        <div className="composer__footer">
          <div className="composer__tools">
            <button
              className="icon-button icon-button--blue"
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              aria-label="Add image"
              title="Add image"
            >
              <ImagePlus size={19} />
            </button>
            <input
              ref={fileInput}
              className="visually-hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={uploadImage}
            />
            <span className="muted composer-count">{content.length}/280</span>
            {uploading && <span className="muted">Uploading image…</span>}
          </div>
          <button
            className="button button--primary button--small"
            type="submit"
            disabled={submitting || uploading || (!content.trim() && !imageUrl)}
          >
            {submitting ? 'Posting…' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  )
}
