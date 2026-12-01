/** מחלץ הודעה קריאה משגיאת axios / FastAPI. */
export function getErrorMessage(err) {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    // שגיאות ולידציה של FastAPI (422)
    return detail
      .map((d) => `${(d.loc || []).slice(1).join('.') || 'שדה'}: ${d.msg}`)
      .join(' · ')
  }
  if (!err?.response) return 'לא ניתן להתחבר לשרת'
  return 'אירעה שגיאה, נסו שוב'
}
