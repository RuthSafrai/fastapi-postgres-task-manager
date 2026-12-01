import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { RequireAuth, RequirePermission } from './auth/guards.jsx'
import { canCreateTask, canViewUsers } from './auth/permissions.js'
import LoginPage from './pages/LoginPage.jsx'
import TasksPage from './pages/TasksPage.jsx'
import TaskDetailsPage from './pages/TaskDetailsPage.jsx'
import TaskFormPage from './pages/TaskFormPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import { ForbiddenPage, NotFoundPage, UnauthorizedPage } from './pages/ErrorPages.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/401" element={<UnauthorizedPage />} />
      <Route path="/403" element={<ForbiddenPage />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/tasks" replace />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route
          path="tasks/new"
          element={
            <RequirePermission check={canCreateTask}>
              <TaskFormPage />
            </RequirePermission>
          }
        />
        <Route path="tasks/:taskId" element={<TaskDetailsPage />} />
        {/* ההרשאה לעריכה תלויה בבעלות על המשימה, לכן היא נבדקת בתוך הדף אחרי הטעינה */}
        <Route path="tasks/:taskId/edit" element={<TaskFormPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route
          path="users"
          element={
            <RequirePermission check={canViewUsers}>
              <UsersPage />
            </RequirePermission>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
