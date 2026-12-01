// שמירת הטוקנים ב-localStorage + פענוח JWT.
// כל שינוי (כולל מלשונית אחרת) מודיע למנויים, כך שהתנתקות בלשונית אחת מנתקת את כולן.

const ACCESS_KEY = 'tm_access_token'
const REFRESH_KEY = 'tm_refresh_token'

const listeners = new Set()

function emit() {
  listeners.forEach((fn) => fn())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

window.addEventListener('storage', (e) => {
  if (e.key === null || e.key === ACCESS_KEY || e.key === REFRESH_KEY) emit()
})

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}

export function setTokens({ access_token, refresh_token }) {
  localStorage.setItem(ACCESS_KEY, access_token)
  if (refresh_token) localStorage.setItem(REFRESH_KEY, refresh_token)
  emit()
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
  emit()
}

/** מפענח את ה-payload של JWT (ללא אימות חתימה — האימות נעשה בשרת). */
export function decodeJwt(token) {
  try {
    const part = token.split('.')[1]
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    // TextDecoder כדי ששם משתמש בעברית יפוענח נכון
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

/** האם הטוקן פג (או יפוג בתוך skewSeconds השניות הקרובות). */
export function isTokenExpired(token, skewSeconds = 0) {
  const payload = token && decodeJwt(token)
  if (!payload?.exp) return true
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000
}
