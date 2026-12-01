import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { tasksApi } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { canCreateTask, canReadAll, canWriteTask } from '../auth/permissions.js'
import { Alert, Loading, PriorityBadge, StatusBadge } from '../components/ui.jsx'
import { useApiErrorHandler, useFetch } from '../hooks/useApi.js'
import { useLookups } from '../hooks/useLookups.js'
import { PRIORITY_LABELS, STATUS_LABELS, formatDate } from '../labels.js'

const PAGE_SIZE = 20
const FILTER_KEYS = ['status_filter', 'priority', 'project_id', 'user_id']

export default function TasksPage() {
  const { user } = useAuth()
  const lookups = useLookups()
  const handleError = useApiErrorHandler()
  const [params, setParams] = useSearchParams()
  const [actionError, setActionError] = useState(null)

  const page = Number(params.get('page')) || 0
  const query = { skip: page * PAGE_SIZE, limit: PAGE_SIZE }
  FILTER_KEYS.forEach((k) => params.get(k) && (query[k] = params.get(k)))

  const { data: tasks, loading, error, reload } = useFetch(
    () => tasksApi.list(query),
    [params.toString()],
  )

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  function goToPage(p) {
    const next = new URLSearchParams(params)
    next.set('page', String(p))
    setParams(next)
  }

  async function handleDelete(task) {
    if (!window.confirm(`למחוק את המשימה "${task.title}"?`)) return
    setActionError(null)
    try {
      await tasksApi.remove(task.id)
      reload()
    } catch (err) {
      setActionError(handleError(err, { redirect: false }))
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>משימות</h1>
        {canCreateTask(user) && (
          <Link className="btn btn-primary" to="/tasks/new">
            + משימה חדשה
          </Link>
        )}
      </div>

      <div className="filters">
        <select value={params.get('status_filter') || ''} onChange={(e) => setFilter('status_filter', e.target.value)}>
          <option value="">כל הסטטוסים</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <select value={params.get('priority') || ''} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">כל העדיפויות</option>
          {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <select value={params.get('project_id') || ''} onChange={(e) => setFilter('project_id', e.target.value)}>
          <option value="">כל הפרויקטים</option>
          {lookups.projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        {canReadAll(user) && (
          <select value={params.get('user_id') || ''} onChange={(e) => setFilter('user_id', e.target.value)}>
            <option value="">כל המשתמשים</option>
            {lookups.users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        )}
      </div>

      <Alert>{error || actionError}</Alert>

      {loading ? (
        <Loading />
      ) : tasks?.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>כותרת</th>
                <th>סטטוס</th>
                <th>עדיפות</th>
                <th>תאריך יעד</th>
                <th>שעות</th>
                <th>אחראי</th>
                <th>פרויקט</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <Link to={`/tasks/${task.id}`}>{task.title}</Link>
                  </td>
                  <td><StatusBadge status={task.status} /></td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td>{formatDate(task.due_date)}</td>
                  <td>{task.estimated_hours}</td>
                  <td>{lookups.userName(task.user_id)}</td>
                  <td>{lookups.projectName(task.project_id)}</td>
                  <td className="row-actions">
                    {/* כפתורי עריכה/מחיקה רק למי שרשאי לכתוב במשימה */}
                    {canWriteTask(user, task) && (
                      <>
                        <Link className="btn btn-sm" to={`/tasks/${task.id}/edit`}>עריכה</Link>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(task)}>
                          מחיקה
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        !error && <p className="empty">אין משימות להצגה.</p>
      )}

      <div className="pagination">
        <button className="btn btn-sm" disabled={page === 0} onClick={() => goToPage(page - 1)}>
          הקודם
        </button>
        <span>עמוד {page + 1}</span>
        <button
          className="btn btn-sm"
          disabled={!tasks || tasks.length < PAGE_SIZE}
          onClick={() => goToPage(page + 1)}
        >
          הבא
        </button>
      </div>
    </section>
  )
}
