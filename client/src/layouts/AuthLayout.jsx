import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import api from '../services/api'

export default function AuthLayout({ title, description, children, footer }) {
  const [googleEnabled, setGoogleEnabled] = useState(false)

  useEffect(() => {
    api
      .get('/auth/providers')
      .then(({ data }) => setGoogleEnabled(Boolean(data.google)))
      .catch(() => setGoogleEnabled(false))
  }, [])

  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

  return (
    <div className="auth-page">
      <header className="auth-header">
        <Link className="brand" to="/" aria-label="X-Clone home">
          <span className="brand-mark" aria-hidden="true">x</span>
          <span>X-Clone</span>
        </Link>
        <nav aria-label="Account navigation">
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </nav>
      </header>
      <main className="auth-main">
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card__heading">
            <span className="auth-card__mark" aria-hidden="true">x</span>
            <h1 id="auth-title">{title}</h1>
            <p>{description}</p>
          </div>
          {googleEnabled && (
            <>
              <a className="button button--google" href={`${apiBase}/auth/google`}>
                <span className="google-g" aria-hidden="true">G</span>
                Continue with Google
              </a>
              <div className="auth-divider"><span>or continue with email</span></div>
            </>
          )}
          {children}
          <div className="auth-card__footer">{footer}</div>
        </section>
      </main>
    </div>
  )
}
