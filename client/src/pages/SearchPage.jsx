import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Avatar from '../components/Avatar'
import PostCard from '../components/PostCard'
import { EmptyState, ErrorMessage, LoadingState } from '../components/Feedback'
import api, { getErrorMessage } from '../services/api'

const searchTypes = [
  { value: 'all', label: 'Top' },
  { value: 'users', label: 'People' },
  { value: 'posts', label: 'Posts' },
  { value: 'hashtags', label: 'Hashtags' },
]

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const type = searchTypes.some((item) => item.value === params.get('type'))
    ? params.get('type')
    : 'all'
  const [draft, setDraft] = useState({ sourceQuery: query, value: query })
  const input = draft.sourceQuery === query ? draft.value : query
  const [results, setResults] = useState({ users: [], posts: [] })
  const [resolvedKey, setResolvedKey] = useState('')
  const [error, setError] = useState('')
  const requestKey = `${type}\u0000${query}`
  const loading = Boolean(query.trim()) && resolvedKey !== requestKey

  useEffect(() => {
    let active = true
    if (!query.trim()) return () => { active = false }
    api
      .get('/search', { params: { q: query, type, limit: 30 } })
      .then(({ data }) => {
        if (active) {
          setResults(data)
          setResolvedKey(requestKey)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Search failed.'))
          setResolvedKey(requestKey)
        }
      })

    return () => { active = false }
  }, [query, type, requestKey])

  function submitSearch(event) {
    event.preventDefault()
    setError('')
    setDraft({ sourceQuery: query, value: input })
    setParams({ q: input.trim(), type })
  }

  return (
    <>
      <header className="page-header"><h1>Explore</h1></header>
      <form className="search-form" role="search" onSubmit={submitSearch}>
        <Search size={19} aria-hidden="true" />
        <label className="visually-hidden" htmlFor="search-query">Search posts and people</label>
        <input
          id="search-query"
          value={input}
          onChange={(event) => setDraft({ sourceQuery: query, value: event.target.value })}
          placeholder="Search X-Clone"
          maxLength={100}
        />
        <button className="button button--primary button--small" type="submit">Search</button>
      </form>
      <nav className="search-tabs" aria-label="Search result type">
        {searchTypes.map((item) => (
          <button
            type="button"
            className={type === item.value ? 'is-active' : ''}
            key={item.value}
            onClick={() => {
              setError('')
              setParams({ q: query, type: item.value })
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {!loading && <ErrorMessage>{error}</ErrorMessage>}
      {loading ? (
        <LoadingState label="Searching…" />
      ) : !query ? (
        <EmptyState title="Search X-Clone">Find people, posts, or a hashtag.</EmptyState>
      ) : !results.users.length && !results.posts.length ? (
        <EmptyState title="No results">Try another search term.</EmptyState>
      ) : (
        <div className="search-results">
          {results.users.map((user) => (
            <Link className="search-user" to={`/profile/${user.username}`} key={user.id}>
              <Avatar user={user} />
              <span>
                <strong>{user.displayName}</strong>
                <span className="muted">@{user.username}</span>
                {user.bio && <span>{user.bio}</span>}
              </span>
            </Link>
          ))}
          {results.posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </>
  )
}
