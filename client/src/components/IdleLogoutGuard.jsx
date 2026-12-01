import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import {
  IDLE_TIMEOUT_MS,
  IDLE_WARNING_MS,
  getIdleRemainingMs,
  getLastActivity,
  markActivity,
} from '../auth/idle.js'

const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'wheel']

/**
 * ניתוק אוטומטי אחרי חוסר פעילות (ברירת מחדל 15 דקות).
 * דקה לפני הניתוק מוצגת אזהרה; בזמן האזהרה רק לחיצה על "הישאר מחובר" מאפסת את הטיימר.
 */
export default function IdleLogoutGuard() {
  const { logout } = useAuth()
  const [secondsLeft, setSecondsLeft] = useState(null)
  const logoutRef = useRef(logout)
  useEffect(() => {
    logoutRef.current = logout
  }, [logout])

  useEffect(() => {
    if (!getLastActivity()) markActivity()

    let lastWrite = 0
    const onActivity = () => {
      const now = Date.now()
      if (getIdleRemainingMs() <= IDLE_WARNING_MS) return // האזהרה מוצגת
      if (now - lastWrite < 5000) return // לא כותבים ל-localStorage בכל תזוזת עכבר
      lastWrite = now
      markActivity()
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))

    const tick = () => {
      const remaining = getIdleRemainingMs()
      if (remaining <= 0) {
        logoutRef.current('idle')
      } else if (remaining <= IDLE_WARNING_MS) {
        setSecondsLeft(Math.ceil(remaining / 1000))
      } else {
        setSecondsLeft(null)
      }
    }
    tick()
    const id = setInterval(tick, 1000)

    return () => {
      clearInterval(id)
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity))
    }
  }, [])

  if (secondsLeft == null) return null

  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true">
      <div className="modal">
        <h2>עדיין כאן?</h2>
        <p>
          לא זוהתה פעילות במשך {Math.round(IDLE_TIMEOUT_MS / 60000)} דקות כמעט.
          <br />
          תנותק/י אוטומטית בעוד <strong>{secondsLeft}</strong> שניות.
        </p>
        <div className="actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              markActivity()
              setSecondsLeft(null)
            }}
          >
            הישאר/י מחובר/ת
          </button>
          <button className="btn" onClick={() => logout('logout')}>
            התנתקות
          </button>
        </div>
      </div>
    </div>
  )
}
