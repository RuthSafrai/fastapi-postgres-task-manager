// מעקב אחר פעילות המשתמש לצורך ניתוק אוטומטי.
// זמן הפעילות האחרון נשמר ב-localStorage כדי שכל הלשוניות יחלקו אותו טיימר.

const KEY = 'tm_last_activity'

export const IDLE_TIMEOUT_MS =
  (Number(import.meta.env.VITE_IDLE_TIMEOUT_MINUTES) || 15) * 60 * 1000

/** כמה זמן לפני הניתוק מציגים אזהרה. */
export const IDLE_WARNING_MS = 60 * 1000

export function markActivity() {
  localStorage.setItem(KEY, String(Date.now()))
}

export function clearActivity() {
  localStorage.removeItem(KEY)
}

export function getLastActivity() {
  return Number(localStorage.getItem(KEY)) || 0
}

export function getIdleRemainingMs() {
  const last = getLastActivity()
  if (!last) return IDLE_TIMEOUT_MS
  return IDLE_TIMEOUT_MS - (Date.now() - last)
}

/** למשל: הדפדפן נסגר ונפתח אחרי שעה — הסשן כבר לא תקף. */
export function isIdleExpired() {
  return getLastActivity() > 0 && getIdleRemainingMs() <= 0
}
