// הרשאות בצד הלקוח — מראה של permissions.py בשרת.
// משמשות רק להצגה/הסתרה של כפתורים ודפים. השרת הוא מקור האמת ובודק כל בקשה.

export const ROLES = {
  ADMIN: 'admin',
  SECRETARY: 'secretary',
  DEVELOPER: 'developer',
}

export const ROLE_LABELS = {
  admin: 'מנהל',
  secretary: 'מזכיר',
  developer: 'מפתח',
}

export const isAdmin = (user) => user?.role === ROLES.ADMIN

/** מנהל ומזכיר רואים את כל הנתונים; מפתח רק את שלו. */
export const canReadAll = (user) =>
  user?.role === ROLES.ADMIN || user?.role === ROLES.SECRETARY

/** מזכיר הוא קריאה בלבד. */
export const canCreateTask = (user) => Boolean(user) && user.role !== ROLES.SECRETARY

/** מנהל — הכול; מזכיר — כלום; אחר — רק משימות שלו. (כולל הוספת תגובות) */
export const canWriteTask = (user, task) => {
  if (!user || !task) return false
  if (isAdmin(user)) return true
  return user.role !== ROLES.SECRETARY && task.user_id === user.id
}

export const canAssignTasks = isAdmin
export const canManageProjects = isAdmin
export const canManageUsers = isAdmin
export const canViewUsers = canReadAll
