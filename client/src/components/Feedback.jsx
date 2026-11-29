export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="feedback feedback--loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p className="error-message" role="alert">
      {children}
    </p>
  )
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  )
}
