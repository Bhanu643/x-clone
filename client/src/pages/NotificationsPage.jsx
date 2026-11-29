import { Bell, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Avatar from '../components/Avatar'
import { EmptyState, ErrorMessage, LoadingState } from '../components/Feedback'
import api, { getErrorMessage } from '../services/api'
import { formatRelativeDate } from '../utils/formatDate'

const notificationCopy = {
  follow: 'followed you',
  like: 'liked your post',
  comment: 'replied to your post',
  repost: 'reposted your post',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get('/notifications')
      .then(({ data }) => {
        if (!active) return
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError, 'Could not load notifications.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function markAllRead() {
    try {
      await api.put('/notifications/read-all')
      setNotifications((current) => current.map((item) => ({ ...item, readAt: new Date().toISOString() })))
      setUnreadCount(0)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update notifications.'))
    }
  }

  async function markRead(notification) {
    if (notification.readAt) return
    try {
      const { data } = await api.put(`/notifications/${notification.id}/read`)
      setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, readAt: data.readAt } : item))
      setUnreadCount((count) => Math.max(0, count - 1))
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update this notification.'))
    }
  }

  return (
    <>
      <header className="page-header page-header--actions">
        <h1>Notifications</h1>
        {unreadCount > 0 && (
          <button type="button" className="icon-button" onClick={markAllRead} title="Mark all as read" aria-label="Mark all notifications as read">
            <Check size={19} />
          </button>
        )}
      </header>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? <LoadingState label="Loading notifications…" /> : !notifications.length ? (
        <EmptyState title="Nothing to see here — yet">
          <Bell size={24} aria-hidden="true" />
          When someone interacts with you, you&apos;ll find it here.
        </EmptyState>
      ) : (
        <ul className="notification-list">
          {notifications.map((item) => (
            <li className={`notification-item${item.readAt ? '' : ' is-unread'}`} key={item.id}>
              <Avatar user={item.sender} />
              <div>
                <p><Link to={`/profile/${item.sender.username}`} onClick={() => markRead(item)}><strong>{item.sender.displayName}</strong></Link> {notificationCopy[item.type] || 'interacted with you'}.</p>
                <time dateTime={item.createdAt}>{formatRelativeDate(item.createdAt)}</time>
                {item.post?.content && <p className="notification-post">{item.post.content}</p>}
                {item.post && <Link className="notification-open-post" to={`/post/${item.post.id}`} onClick={() => markRead(item)}>View post</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
