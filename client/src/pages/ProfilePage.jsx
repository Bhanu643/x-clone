import { CalendarDays, Camera, Pencil, UserRoundPlus, UserRoundCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Avatar from '../components/Avatar'
import PostFeed from '../components/PostFeed'
import { ErrorMessage, LoadingState } from '../components/Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

function EditProfileForm({ user, onCancel, onSaved }) {
  const [form, setForm] = useState({
    displayName: user.displayName,
    bio: user.bio || '',
    avatarUrl: user.avatarUrl || '',
    coverImageUrl: user.coverImageUrl || '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const { data } = await api.put('/users/profile', form)
      onSaved(data.user)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel()
    }}>
      <section className="edit-profile-modal" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title">
        <div className="modal-heading">
          <h2 id="edit-profile-title">Edit profile</h2>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Close">×</button>
        </div>
        <form className="edit-profile-form" onSubmit={saveProfile}>
          <label>Display name
            <input value={form.displayName} onChange={(event) => update('displayName', event.target.value)} maxLength={50} required />
          </label>
          <label>Bio
            <textarea value={form.bio} onChange={(event) => update('bio', event.target.value)} maxLength={160} rows={3} />
          </label>
          <label>Avatar image URL
            <input type="url" value={form.avatarUrl} onChange={(event) => update('avatarUrl', event.target.value)} placeholder="https://…" />
          </label>
          <label>Cover image URL
            <input type="url" value={form.coverImageUrl} onChange={(event) => update('coverImageUrl', event.target.value)} placeholder="https://…" />
          </label>
          <ErrorMessage>{error}</ErrorMessage>
          <div className="modal-actions">
            <button type="button" className="button button--secondary" onClick={onCancel}>Cancel</button>
            <button className="button button--primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default function ProfilePage() {
  const { username } = useParams()
  const { user: currentUser, setUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loadedUsername, setLoadedUsername] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get(`/users/${encodeURIComponent(username)}`)
      .then(({ data }) => {
        if (active) {
          setProfile(data.user)
          setLoadedUsername(username)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Could not load this profile.'))
          setLoadedUsername(username)
        }
      })
    return () => { active = false }
  }, [username])

  async function toggleFollow() {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post(`/users/${profile.id}/follow`)
      setProfile(data.user)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update follow status.'))
    } finally {
      setBusy(false)
    }
  }

  function saveProfile(updatedUser) {
    setProfile(updatedUser)
    setUser(updatedUser)
    setEditing(false)
  }

  if (loadedUsername !== username) return <LoadingState label="Loading profile…" />
  if (!profile) return <div className="page-padding"><ErrorMessage>{error || 'User not found.'}</ErrorMessage></div>

  const isOwnProfile = profile.id === currentUser.id

  return (
    <>
      <header className="page-header page-header--profile">
        <Link className="back-link" to="/home" aria-label="Back to home">‹</Link>
        <div><h1>{profile.displayName}</h1><span>{profile.followersCount} followers</span></div>
      </header>
      <div className="profile-cover">
        {profile.coverImageUrl ? <img src={profile.coverImageUrl} alt="" /> : <Camera size={28} aria-hidden="true" />}
      </div>
      <section className="profile-summary">
        <div className="profile-summary__top">
          <Avatar user={profile} size="large" />
          {isOwnProfile ? (
            <button className="button button--secondary" onClick={() => setEditing(true)}>
              <Pencil size={15} /> Edit profile
            </button>
          ) : (
            <button className={`button ${profile.isFollowing ? 'button--secondary' : 'button--dark'}`} onClick={toggleFollow} disabled={busy}>
              {profile.isFollowing ? <UserRoundCheck size={16} /> : <UserRoundPlus size={16} />}
              {profile.isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
        <h2>{profile.displayName}</h2>
        <p className="muted">@{profile.username}</p>
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}
        <p className="profile-joined"><CalendarDays size={16} /> Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        <div className="profile-counts">
          <span><strong>{profile.followingCount}</strong> Following</span>
          <span><strong>{profile.followersCount}</strong> Followers</span>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
      </section>
      <div className="profile-posts-heading"><h2>Posts</h2></div>
      <PostFeed key={username} author={username} />
      {editing && <EditProfileForm user={profile} onCancel={() => setEditing(false)} onSaved={saveProfile} />}
    </>
  )
}
