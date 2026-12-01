import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/errors.js'

/**
 * מחזיר פונקציה שמטפלת בשגיאת API:
 * - פג תוקף (401) — כבר טופל גלובלית, מתעלמים
 * - 403 / 404 בטעינת דף — מעבר לדף השגיאה
 * - אחרת — מחזירה הודעה להצגה
 */
export function useApiErrorHandler() {
  const navigate = useNavigate()
  return useCallback(
    (err, { redirect = true } = {}) => {
      if (err?.sessionExpired) return null
      const status = err?.response?.status
      if (redirect && status === 403) {
        navigate('/403', { replace: true })
        return null
      }
      if (redirect && status === 404) {
        navigate('/404', { replace: true })
        return null
      }
      return getErrorMessage(err)
    },
    [navigate],
  )
}

/** טעינת נתונים לדף. fetcher מחזיר Promise; deps קובעים מתי לטעון מחדש. */
export function useFetch(fetcher, deps) {
  const handleError = useApiErrorHandler()
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    fetcher()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((err) => {
        if (!cancelled) setState({ data: null, loading: false, error: handleError(err) })
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
