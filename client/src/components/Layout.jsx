import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { ROLE_LABELS, canViewUsers } from '../auth/permissions.js'
import IdleLogoutGuard from './IdleLogoutGuard.jsx'

export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">ניהול משימות</span>
          <nav className="nav">
            <NavLink to="/tasks">משימות</NavLink>
            <NavLink to="/projects">פרויקטים</NavLink>
            {canViewUsers(user) && <NavLink to="/users">משתמשים</NavLink>}
          </nav>
          <div className="user-box">
            <span className="user-name">{user.username}</span>
            <span className={`role-badge role-${user.role}`}>
              {ROLE_LABELS[user.role] ?? user.role}
            </span>
            <button className="btn btn-ghost" onClick={() => logout('logout')}>
              התנתקות
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <Outlet />
      </main>

      <IdleLogoutGuard />
    </div>
  )
}
