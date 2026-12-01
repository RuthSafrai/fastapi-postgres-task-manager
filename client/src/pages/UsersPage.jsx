import { useState } from 'react'
import { usersApi } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLES, ROLE_LABELS, canManageUsers } from '../auth/permissions.js'
import { Alert, Loading } from '../components/ui.jsx'
import { useApiErrorHandler, useFetch } from '../hooks/useApi.js'
import { formatDate } from '../labels.js'

const EMPTY = {
  name: '',
  username: '',
  email: '',
  password: '',
  role: ROLES.DEVELOPER,
  is_active: true,
}

/** מנהל: צפייה, יצירה ומחיקה. מזכיר: צפייה בלבד. */
export default function UsersPage() {
  const { user } = useAuth()
  const manage = canManageUsers(user)
  const handleError = useApiErrorHandler()
  const { data: users, loading, error, reload } = useFetch(() => usersApi.list(), [])
  const [form, setForm] = useState(EMPTY)
  const [actionError, setActionError] = useState(null)

  const update = (field) => (e) =>
    setForm({ ...form, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function handleCreate(e) {
    e.preventDefault()
    setActionError(null)
    try {
      await usersApi.create(form)
      setForm(EMPTY)
      reload()
    } catch (err) {
      setActionError(handleError(err, { redirect: false }))
    }
  }

  async function handleDelete(u) {
    if (!window.confirm(`למחוק את המשתמש "${u.name}"?`)) return
    setActionError(null)
    try {
      await usersApi.remove(u.id)
      reload()
    } catch (err) {
      setActionError(handleError(err, { redirect: false }))
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>משתמשים</h1>
        {!manage && <span className="muted">צפייה בלבד</span>}
      </div>

      {manage && (
        <form className="card form-grid" onSubmit={handleCreate}>
          <h3 className="span-2">משתמש חדש</h3>
          <label className="field">
            <span>שם מלא</span>
            <input value={form.name} onChange={update('name')} required />
          </label>
          <label className="field">
            <span>שם משתמש</span>
            <input value={form.username} onChange={update('username')} required />
          </label>
          <label className="field">
            <span>אימייל</span>
            <input type="email" value={form.email} onChange={update('email')} required />
          </label>
          <label className="field">
            <span>סיסמה</span>
            <input type="password" value={form.password} onChange={update('password')} required />
          </label>
          <label className="field">
            <span>תפקיד</span>
            <select value={form.role} onChange={update('role')}>
              {Object.values(ROLES).map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </label>
          <label className="field checkbox">
            <input type="checkbox" checked={form.is_active} onChange={update('is_active')} />
            <span>פעיל</span>
          </label>
          <div className="actions span-2">
            <button className="btn btn-primary">יצירת משתמש</button>
          </div>
        </form>
      )}

      <Alert>{error || actionError}</Alert>
      {loading ? (
        <Loading />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>שם</th>
                <th>שם משתמש</th>
                <th>אימייל</th>
                <th>תפקיד</th>
                <th>פעיל</th>
                <th>נוצר</th>
                {manage && <th />}
              </tr>
            </thead>
            <tbody>
              {users?.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`role-badge role-${u.role}`}>{ROLE_LABELS[u.role] ?? u.role}</span>
                  </td>
                  <td>{u.is_active ? '✓' : '✗'}</td>
                  <td>{formatDate(u.created_at)}</td>
                  {manage && (
                    <td className="row-actions">
                      {u.id !== user.id && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u)}>
                          מחיקה
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
