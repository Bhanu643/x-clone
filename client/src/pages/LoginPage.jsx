import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import AuthLayout from '../layouts/AuthLayout'
import { ErrorMessage } from '../components/Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/login', form)
      setUser(data.user)
      navigate(location.state?.from?.pathname || '/home', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not sign in. Try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Log in to X-Clone"
      description="Welcome back! Sign in to continue"
      footer={<>Don't have an account? <Link to="/register">Sign up</Link></>}
    >
      {searchParams.get('error') && (
        <ErrorMessage>Google sign-in could not be completed. Please try again.</ErrorMessage>
      )}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            required
            maxLength={72}
          />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <button className="button button--primary" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </AuthLayout>
  )
}
