import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PasswordInput from '../components/PasswordInput'
import ThemeToggle from '../components/ThemeToggle'

export default function Login() {
  const { loginWithGoogle, loginWithPassword, registerWithPassword } = useAuth()
  const navigate = useNavigate()
  const [isRegistering, setIsRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setErr('')
    setSubmitting(true)
    try {
      if (isRegistering) {
        await registerWithPassword(email.split('@')[0], email, password)
      } else {
        await loginWithPassword(email, password)
      }
      navigate('/')
    } catch (e) {
      setErr(e.response?.data?.detail || (isRegistering
        ? 'Account creation failed. Check your details and try again.'
        : 'Sign-in failed. Check your email and password.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSuccess = async (response) => {
    setErr('')
    setSubmitting(true)
    try {
      await loginWithGoogle(response.credential)
      navigate('/')
    } catch (e) {
      setErr(e.response?.data?.detail || 'Google sign-in failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const switchMode = () => {
    setIsRegistering((current) => !current)
    setErr('')
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <ThemeToggle />
        <h1>ExpenseFlow</h1>
        <p className="sub">
          {isRegistering ? 'Create an account to start tracking expenses' : 'Sign in to track your daily expenses'}
        </p>
        <form onSubmit={handlePasswordSubmit}>
          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <PasswordInput
              id="auth-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              minLength={6}
              required
            />
          </div>
          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in with password'}
          </button>
        </form>
        {!isRegistering && (
          <p className="auth-hint">
            Google users can set a password for this same account from Profile after signing in.
          </p>
        )}
        <p className="toggle-link">
          {isRegistering ? 'Already have an account? ' : 'New here? '}
          <a href="#" onClick={(event) => { event.preventDefault(); switchMode() }}>
            {isRegistering ? 'Sign in' : 'Create an account'}
          </a>
        </p>
        <div className="auth-divider"><span>or continue with</span></div>
        <div className="google-login">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setErr('Google sign-in was cancelled or failed.')}
          />
        </div>
        {err && <div className="err" role="alert">{err}</div>}
      </div>
    </div>
  )
}
