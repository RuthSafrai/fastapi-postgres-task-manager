import { useState } from 'react'
import { Link } from 'react-router-dom'
import { projectsApi } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { canManageProjects } from '../auth/permissions.js'
import { Alert, Loading } from '../components/ui.jsx'
import { useApiErrorHandler, useFetch } from '../hooks/useApi.js'
import { formatDate } from '../labels.js'

export default function ProjectsPage() {
  const { user } = useAuth()
  const handleError = useApiErrorHandler()
  const { data: projects, loading, error, reload } = useFetch(() => projectsApi.list(), [])
  const [form, setForm] = useState({ name: '', description: '' })
  const [formError, setFormError] = useState(null)

  async function handleCreate(e) {
    e.preventDefault()
    setFormError(null)
    try {
      await projectsApi.create({
        name: form.name.trim(),
        description: form.description.trim() || null,
      })
      setForm({ name: '', description: '' })
      reload()
    } catch (err) {
      setFormError(handleError(err, { redirect: false }))
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>פרויקטים</h1>
      </div>

      {/* יצירת פרויקט — מנהל בלבד */}
      {canManageProjects(user) && (
        <form className="card inline-form" onSubmit={handleCreate}>
          <input
            placeholder="שם הפרויקט"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            placeholder="תיאור (לא חובה)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <button className="btn btn-primary">+ פרויקט חדש</button>
          <Alert>{formError}</Alert>
        </form>
      )}

      <Alert>{error}</Alert>
      {loading ? (
        <Loading />
      ) : projects?.length ? (
        <div className="grid">
          {projects.map((p) => (
            <div key={p.id} className="card project-card">
              <h3>{p.name}</h3>
              <p className="muted">{p.description || 'ללא תיאור'}</p>
              <div className="project-footer">
                <span className="muted">נוצר {formatDate(p.created_at)}</span>
                <Link to={`/tasks?project_id=${p.id}`}>למשימות ←</Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !error && <p className="empty">אין פרויקטים להצגה.</p>
      )}
    </section>
  )
}
