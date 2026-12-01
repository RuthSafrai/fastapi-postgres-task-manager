import axios from 'axios'
import api, { API_URL } from './client.js'

const data = (res) => res.data

export const authApi = {
  // OAuth2 password flow: השרת מצפה ל-form-urlencoded. שם משתמש או אימייל.
  // axios "נקי" — 401 כאן הוא "סיסמה שגויה", לא "פג תוקף".
  login: (username, password) =>
    axios
      .post(`${API_URL}/auth/login`, new URLSearchParams({ username, password }))
      .then(data),
  me: () => api.get('/auth/me').then(data),
}

export const tasksApi = {
  list: (params) => api.get('/tasks', { params }).then(data),
  get: (id) => api.get(`/tasks/${id}`).then(data),
  create: (task) => api.post('/tasks', task).then(data),
  update: (id, task) => api.put(`/tasks/${id}`, task).then(data),
  remove: (id) => api.delete(`/tasks/${id}`).then(data),
  comments: (id) => api.get(`/tasks/${id}/comments`, { params: { limit: 100 } }).then(data),
  addComment: (id, content) => api.post(`/tasks/${id}/comments`, { content }).then(data),
}

export const projectsApi = {
  list: (params = { limit: 100 }) => api.get('/projects', { params }).then(data),
  create: (project) => api.post('/projects', project).then(data),
}

export const usersApi = {
  list: (params = { limit: 100 }) => api.get('/users', { params }).then(data),
  create: (user) => api.post('/users', user).then(data),
  remove: (id) => api.delete(`/users/${id}`).then(data),
}
