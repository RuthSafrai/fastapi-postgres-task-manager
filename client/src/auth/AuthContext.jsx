/* eslint-disable react/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setSessionExpiredHandler } from '../api/client.js'
import { authApi } from '../api/endpoints.js'
import {
  clearTokens,
  decodeJwt,
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
  setTokens,
  subscribe,
} from '../api/tokenStorage.js'
import { clearActivity, isIdleExpired, markActivity } from './idle.js'

const AuthContext = createContext(null)

/**
 * המשתמש נגזר מה-JWT: { id, role, username }.
 * access token שפג לא מנתק — הוא יחודש אוטומטית; רק refresh token שפג מנתק.
 */
function readUserFromToken() {
  const refreshToken = getRefreshToken()
  if (!refreshToken || isTokenExpired(refreshToken)) return null
  const payload = decodeJwt(getAccessToken() || '')
  if (!payload?.sub) return null
  return { id: Number(payload.sub), role: payload.role, username: payload.username }
}

function initialUser() {
  // חזרה לאתר אחרי זמן ארוך ללא פעילות — מנקים את הסשן הישן
  if (isIdleExpired()) {
    clearTokens()
    clearActivity()
  }
  return readUserFromToken()
}

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(initialUser)

  // כל שינוי בטוקנים (login / refresh / logout / לשונית אחרת) מעדכן את המשתמש
  useEffect(() => subscribe(() => setUser(readUserFromToken())), [])

  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearActivity()
      navigate('/401', { replace: true })
    })
  }, [navigate])

  const login = useCallback(async (username, password) => {
    const tokens = await authApi.login(username, password)
    markActivity()
    setTokens(tokens)
  }, [])

  /** reason: 'logout' (לחיצה על הכפתור) או 'idle' (ניתוק אוטומטי) */
  const logout = useCallback(
    (reason = 'logout') => {
      clearTokens()
      clearActivity()
      navigate(`/login?reason=${reason}`, { replace: true })
    },
    [navigate],
  )

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
