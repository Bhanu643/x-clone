import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthLayout from '../layouts/AuthLayout'
import { ErrorMessage } from '../components/Feedback'
import useAuth from '../context/useAuth'
import api, { getErrorMessage } from '../services/api'

export default function RegisterPage() {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { setUser } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/register', form)
      setUser(data.user)
      navigate('/home', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create your account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Join X-Clone today"
      description="Create an account to start sharing and following"
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Username
          <input
            type="text"
            autoComplete="username"
            placeholder="e.g. johndoe"
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            required
            minLength={3}
            maxLength={20}
            pattern="[A-Za-z0-9_]+"
          />
        </label>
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
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            required
            minLength={8}
            maxLength={72}
          />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <button className="button button--primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  )
}
