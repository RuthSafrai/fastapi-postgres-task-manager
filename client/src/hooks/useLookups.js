import { useMemo } from 'react'
import { projectsApi, usersApi } from '../api/endpoints.js'
import { useFetch } from './useApi.js'

/** מפות id → שם עבור משתמשים ופרויקטים (לפי מה שהמשתמש רשאי לראות). */
export function useLookups() {
  const { data } = useFetch(
    () => Promise.all([usersApi.list(), projectsApi.list()]),
    [],
  )
  return useMemo(() => {
    const [users = [], projects = []] = data || []
    return {
      users,
      projects,
      userName: (id) =>
        id == null ? 'לא משויך' : users.find((u) => u.id === id)?.name ?? `משתמש #${id}`,
      projectName: (id) =>
        id == null ? '—' : projects.find((p) => p.id === id)?.name ?? `פרויקט #${id}`,
    }
  }, [data])
}
