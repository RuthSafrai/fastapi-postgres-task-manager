import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { tasksApi } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { canWriteTask } from '../auth/permissions.js'
import { Alert, Loading, PriorityBadge, StatusBadge } from '../components/ui.jsx'
import { useApiErrorHandler, useFetch } from '../hooks/useApi.js'
import { useLookups } from '../hooks/useLookups.js'
import { formatDate, formatDateTime } from '../labels.js'

export default function TaskDetailsPage() {
  const { taskId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const lookups = useLookups()
  const handleError = useApiErrorHandler()

  const { data, loading, error, reload } = useFetch(
    () => Promise.all([tasksApi.get(taskId), tasksApi.comments(taskId)]),
    [taskId],
  )
  const [comment, setComment] = useState('')
  const [actionError, setActionError] = useState(null)
  const [sending, setSending] = useState(false)

  if (loading) return <Loading />
  if (error || !data) return <Alert>{error}</Alert>

  const [task, comments] = data
  const canEdit = canWriteTask(user, task)

  async function handleDelete() {
    if (!window.confirm(`למחוק את המשימה "${task.title}"?`)) return
    try {
      await tasksApi.remove(task.id)
      navigate('/tasks', { replace: true })
    } catch (err) {
      setActionError(handleError(err, { redirect: false }))
    }
  }

  async function handleComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    setSending(true)
    setActionError(null)
    try {
      await tasksApi.addComment(task.id, comment.trim())
      setComment('')
      reload()
    } catch (err) {
      setActionError(handleError(err, { redirect: false }))
    } finally {
      setSending(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <Link to="/tasks" className="back-link">→ חזרה למשימות</Link>
          <h1>{task.title}</h1>
        </div>
        {canEdit && (
          <div className="actions">
            <Link className="btn" to={`/tasks/${task.id}/edit`}>עריכה</Link>
            <button className="btn btn-danger" onClick={handleDelete}>מחיקה</button>
          </div>
        )}
      </div>

      <Alert>{actionError}</Alert>

      <div className="card">
        <dl className="details">
          <dt>סטטוס</dt><dd><StatusBadge status={task.status} /></dd>
          <dt>עדיפות</dt><dd><PriorityBadge priority={task.priority} /></dd>
          <dt>תאריך יעד</dt><dd>{formatDate(task.due_date)}</dd>
          <dt>הערכת שעות</dt><dd>{task.estimated_hours}</dd>
          <dt>אחראי</dt><dd>{lookups.userName(task.user_id)}</dd>
          <dt>פרויקט</dt><dd>{lookups.projectName(task.project_id)}</dd>
          <dt>נוצרה</dt><dd>{formatDateTime(task.created_at)}</dd>
        </dl>
        {task.description && <p className="description">{task.description}</p>}
      </div>

      <h2>תגובות ({comments.length})</h2>
      <div className="comments">
        {comments.length === 0 && <p className="empty">אין עדיין תגובות.</p>}
        {comments.map((c) => (
          <div key={c.id} className="comment">
            <div className="comment-meta">
              <strong>{c.user_id === user.id ? 'אני' : lookups.userName(c.user_id)}</strong>
              <span className="muted">{formatDateTime(c.created_at)}</span>
            </div>
            <p>{c.content}</p>
          </div>
        ))}
      </div>

      {canEdit ? (
        <form className="card comment-form" onSubmit={handleComment}>
          <textarea
            rows={3}
            placeholder="כתיבת תגובה…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button className="btn btn-primary" disabled={sending || !comment.trim()}>
            {sending ? 'שולח…' : 'הוספת תגובה'}
          </button>
        </form>
      ) : (
        <p className="muted">צפייה בלבד — אין לך הרשאה להוסיף תגובות למשימה זו.</p>
      )}
    </section>
  )
}
