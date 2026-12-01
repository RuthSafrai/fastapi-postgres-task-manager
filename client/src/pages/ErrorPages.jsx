import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clearTokens } from '../api/tokenStorage.js'
import { useAuth } from '../auth/AuthContext.jsx'

function ErrorPage({ code, title, children, actions }) {
  return (
    <div className="center-page">
      <div className="card error-card">
        <div className="error-code">{code}</div>
        <h1>{title}</h1>
        <div className="muted">{children}</div>
        <div className="actions">{actions}</div>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <ErrorPage
      code="404"
      title="הדף לא נמצא"
      actions={
        <Link className="btn btn-primary" to="/">
          לדף הבית
        </Link>
      }
    >
      הכתובת שביקשת לא קיימת, או שהפריט נמחק.
    </ErrorPage>
  )
}

export function ForbiddenPage() {
  const navigate = useNavigate()
  return (
    <ErrorPage
      code="403"
      title="אין הרשאה"
      actions={
        <>
          <button className="btn" onClick={() => navigate(-1)}>
            חזרה
          </button>
          <Link className="btn btn-primary" to="/">
            לדף הבית
          </Link>
        </>
      }
    >
      אין לך הרשאה לצפות בדף זה או לבצע את הפעולה.
    </ErrorPage>
  )
}

const REDIRECT_SECONDS = 5

/** 401 — לא מחובר / פג תוקף. מעביר אוטומטית לדף ההתחברות. */
export function UnauthorizedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS)

  useEffect(() => {
    if (user) clearTokens()
  }, [user])

  useEffect(() => {
    if (seconds <= 0) {
      navigate('/login?reason=expired', { replace: true })
      return
    }
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [seconds, navigate])

  return (
    <ErrorPage
      code="401"
      title="נדרשת התחברות"
      actions={
        <Link className="btn btn-primary" to="/login?reason=expired" replace>
          להתחברות
        </Link>
      }
    >
      ההתחברות פגה או שאינך מחובר/ת.
      <br />
      מעבר לדף ההתחברות בעוד {seconds} שניות…
    </ErrorPage>
  )
}
