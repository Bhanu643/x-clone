import { getInitials } from '../utils/formatDate'

export default function Avatar({ user, size = 'medium' }) {
  const label = user?.displayName || user?.username || 'User'

  return user?.avatarUrl ? (
    <img className={`avatar avatar--${size}`} src={user.avatarUrl} alt={`${label}'s avatar`} />
  ) : (
    <span className={`avatar avatar--${size} avatar--fallback`} aria-label={`${label}'s avatar`}>
      {getInitials(label) || '@'}
    </span>
  )
}
