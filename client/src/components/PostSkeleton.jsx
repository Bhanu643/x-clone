export default function PostSkeleton() {
  return (
    <div className="post-skeleton" aria-hidden="true">
      <span className="skeleton skeleton-avatar" />
      <div className="post-skeleton__content">
        <span className="skeleton skeleton-line skeleton-line--short" />
        <span className="skeleton skeleton-line" />
        <span className="skeleton skeleton-line skeleton-line--medium" />
      </div>
    </div>
  )
}
