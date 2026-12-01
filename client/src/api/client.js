import axios from 'axios'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
  setTokens,
} from './tokenStorage.js'

export const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({ baseURL: API_URL })

// נקבע ע"י AuthProvider — מעביר לדף 401 כשאי אפשר לחדש את ההתחברות
let onSessionExpired = () => {}
export function setSessionExpiredHandler(fn) {
  onSessionExpired = fn
}

function expireSession(error) {
  onSessionExpired()
  clearTokens()
  // סימון לשגיאה כדי שהדפים לא יציגו הודעה — המשתמש כבר מועבר לדף 401
  error.sessionExpired = true
  return error
}

// בקשת refresh אחת בכל רגע, גם כשכמה בקשות קיבלו 401 במקביל
let refreshPromise = null

export function refreshTokens() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = getRefreshToken()
      if (!refreshToken) throw new Error('No refresh token')
      // axios "נקי" — בלי ה-interceptors, כדי לא להיכנס ללולאה
      const { data } = await axios.post(`${API_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      })
      setTokens(data)
      return data.access_token
    })().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

/** שגיאת רשת בזמן refresh לא אמורה לנתק את המשתמש — רק דחייה של השרת. */
function isRefreshRejected(err) {
  if (err.message === 'No refresh token') return true
  return [401, 403].includes(err.response?.status)
}

// לפני כל בקשה: מצרפים JWT, ואם הוא עומד לפוג — מחדשים מראש
api.interceptors.request.use(async (config) => {
  let token = getAccessToken()
  if (token && isTokenExpired(token, 10) && getRefreshToken()) {
    try {
      token = await refreshTokens()
    } catch (err) {
      if (isRefreshRejected(err)) throw expireSession(err)
      throw err
    }
  }
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 401 מהשרת: מנסים refresh פעם אחת ושולחים שוב את הבקשה המקורית
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status !== 401 || !original) return Promise.reject(error)

    if (!original._retry && getRefreshToken()) {
      original._retry = true
      try {
        await refreshTokens()
        return api(original)
      } catch (err) {
        if (!isRefreshRejected(err)) return Promise.reject(err)
      }
    }
    return Promise.reject(expireSession(error))
  },
)

export default api
