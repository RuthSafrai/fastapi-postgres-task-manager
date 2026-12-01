import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { tasksApi } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { canAssignTasks, canWriteTask } from '../auth/permissions.js'
import { Alert, Loading } from '../components/ui.jsx'
import { useApiErrorHandler, useFetch } from '../hooks/useApi.js'
import { useLookups } from '../hooks/useLookups.js'
import { PRIORITY_LABELS, STATUS_LABELS } from '../labels.js'

const EMPTY = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'low',
  due_date: '',
  estimated_hours: 1,
  project_id: '',
  user_id: '',
}

/** יצירה (/tasks/new) ועריכה (/tasks/:id/edit) של משימה. */
export default function TaskFormPage() {
  const { taskId } = useParams()
  const isEdit = Boolean(taskId)
  const { user } = useAuth()
  const navigate = useNavigate()
  const lookups = useLookups()
  const handleError = useApiErrorHandler()

  const { data: task, loading, error } = useFetch(
    () => (isEdit ? tasksApi.get(taskId) : Promise.resolve(null)),
    [taskId],
  )
  const [form, setForm] = useState(EMPTY)
  const [saveError, setSaveError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (task) {
      setForm({
        ...EMPTY,
        ...task,
        description: task.description ?? '',
        project_id: task.project_id ?? '',
        user_id: task.user_id ?? '',
      })
    }
  }, [task])

  if (loading) return <Loading />
  if (error) return <Alert>{error}</Alert>
  // אפשר להגיע לכאן מכתובת ישירה — בודקים בעלות לפני שמציגים טופס
  if (isEdit && task && !canWriteTask(user, task)) return <Navigate to="/403" replace />

  const assign = canAssignTasks(user)
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      priority: form.priority,
      due_date: form.due_date,
      estimated_hours: Number(form.estimated_hours),
      project_id: form.project_id ? Number(form.project_id) : null,
    }
    // רק מנהל משייך משימות; למשתמש רגיל השרת משייך אוטומטית אליו
    if (assign) payload.user_id = form.user_id ? Number(form.user_id) : null

    try {
      const saved = isEdit
        ? await tasksApi.update(taskId, payload)
        : await tasksApi.create(payload)
      navigate(`/tasks/${saved.id}`, { replace: true })
    } catch (err) {
      setSaveError(handleError(err, { redirect: false }))
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <Link to={isEdit ? `/tasks/${taskId}` : '/tasks'} className="back-link">→ חזרה</Link>
          <h1>{isEdit ? 'עריכת משימה' : 'משימה חדשה'}</h1>
        </div>
      </div>

      <form className="card form-grid" onSubmit={handleSubmit}>
        <Alert>{saveError}</Alert>

        <label className="field span-2">
          <span>כותרת *</span>
          <input value={form.title} onChange={update('title')} required />
        </label>

        <label className="field span-2">
          <span>תיאור</span>
          <textarea rows={4} value={form.description} onChange={update('description')} />
        </label>

        <label className="field">
          <span>סטטוס</span>
          <select value={form.status} onChange={update('status')}>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>עדיפות</span>
          <select value={form.priority} onChange={update('priority')}>
            {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>תאריך יעד *</span>
          <input type="date" value={form.due_date} onChange={update('due_date')} required />
        </label>

        <label className="field">
          <span>הערכת שעות *</span>
          <input
            type="number"
            min={1}
            value={form.estimated_hours}
            onChange={update('estimated_hours')}
            required
          />
        </label>

        <label className="field">
          <span>פרויקט</span>
          <select value={form.project_id} onChange={update('project_id')}>
            <option value="">ללא פרויקט</option>
            {lookups.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>

        {/* שדה השיוך מוצג רק למנהל */}
        {assign && (
          <label className="field">
            <span>אחראי</span>
            <select value={form.user_id} onChange={update('user_id')}>
              <option value="">לא משויך</option>
              {lookups.users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
        )}

        <div className="actions span-2">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'שומר…' : 'שמירה'}
          </button>
          <Link className="btn" to={isEdit ? `/tasks/${taskId}` : '/tasks'}>ביטול</Link>
        </div>
      </form>
    </section>
  )
}
