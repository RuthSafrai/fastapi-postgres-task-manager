import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '../api/errors.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { IDLE_TIMEOUT_MS } from '../auth/idle.js'
import { Alert } from '../components/ui.jsx'

const REASON_MESSAGES = {
  logout: 'התנתקת בהצלחה.',
  idle: `נותקת אוטומטית אחרי ${Math.round(IDLE_TIMEOUT_MS / 60000)} דקות ללא פעילות.`,
  expired: 'פג תוקף ההתחברות. יש להתחבר מחדש.',
}

/** דף הכניסה למערכת. */
export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname || '/tasks'
  if (user) return <Navigate to={from} replace />

  const reason = REASON_MESSAGES[params.get('reason')]

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(form.username.trim(), form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setSubmitting(false)
    }
  }

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <div className="center-page">
      <form className="card login-card" onSubmit={handleSubmit}>
        <h1>כניסה למערכת</h1>
        <p className="muted">מערכת ניהול משימות לצוות פיתוח</p>

        {reason && !error && <Alert type="info">{reason}</Alert>}
        <Alert>{error}</Alert>

        <label className="field">
          <span>שם משתמש או אימייל</span>
          <input
            autoFocus
            autoComplete="username"
            value={form.username}
            onChange={update('username')}
            required
          />
        </label>
        <label className="field">
          <span>סיסמה</span>
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update('password')}
            required
          />
        </label>

        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'מתחבר…' : 'התחברות'}
        </button>
      </form>
    </div>
  )
}
