import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

/** לא מחובר → דף ההתחברות (ואחרי התחברות חוזרים לדף המבוקש). */
export function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

/** מחובר אבל בלי הרשאה → 403. */
export function RequirePermission({ check, children }) {
  const { user } = useAuth()
  if (!check(user)) return <Navigate to="/403" replace />
  return children
}
