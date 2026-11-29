import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import api, { getErrorMessage } from '../services/api'
import Avatar from './Avatar'
import { ErrorMessage, LoadingState } from './Feedback'

export default function RightSidebar() {
  const [trends, setTrends] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/search/trending'), api.get('/users/suggestions')])
      .then(([trendResponse, userResponse]) => {
        setTrends(trendResponse.data.trends)
        setSuggestions(userResponse.data.users)
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }, [])

  async function followUser(userId) {
    try {
      await api.post(`/users/${userId}/follow`)
      setSuggestions((current) => current.filter((user) => user.id !== userId))
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not follow this user.'))
    }
  }

  return (
    <aside className="right-sidebar">
      <div className="sidebar-panel">
        <h2>What&apos;s happening</h2>
        {loading ? (
          <LoadingState label="Loading trends…" />
        ) : trends.length ? (
          <ul className="trend-list">
            {trends.map((trend) => (
              <li key={trend.tag}>
                <Link to={`/search?q=%23${encodeURIComponent(trend.tag)}&type=hashtags`}>
                  <span className="muted">Trending</span>
                  <strong>#{trend.tag}</strong>
                  <span className="muted">{trend.postCount} posts</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted sidebar-empty">Hashtags from recent posts will appear here.</p>
        )}
      </div>

      <div className="sidebar-panel">
        <h2>Who to follow</h2>
        {loading ? (
          <LoadingState label="Finding people…" />
        ) : suggestions.length ? (
          <ul className="suggestion-list">
            {suggestions.map((user) => (
              <li key={user.id}>
                <Link className="suggestion-user" to={`/profile/${user.username}`}>
                  <Avatar user={user} size="small" />
                  <span>
                    <strong>{user.displayName}</strong>
                    <span className="muted">@{user.username}</span>
                  </span>
                </Link>
                <button className="button button--small button--dark" onClick={() => followUser(user.id)}>
                  Follow
                </button>
              </li>
            ))}
          </ul>
        ) : (
          !loading && <p className="muted sidebar-empty">No suggestions right now.</p>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </aside>
  )
}
