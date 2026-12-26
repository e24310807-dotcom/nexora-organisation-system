
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import './AuthPages.css'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@nexora.local')
  const [password, setPassword] = useState('Nexora123!')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/dashboard" replace />

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login({ email, password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-brand">N</div>
        <p className="auth-eyebrow">NEXORA WORKSPACE</p>
        <h1>Welcome back</h1>
        <p className="auth-description">Sign in to manage your organization.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="auth-footnote">Demo: admin@nexora.local · Nexora123!</p>
        <p className="auth-switch">New to Nexora? <Link to="/signup">Create an account</Link></p>
      </form>
    </main>
  )
}