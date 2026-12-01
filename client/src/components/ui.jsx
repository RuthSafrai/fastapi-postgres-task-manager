import { PRIORITY_LABELS, STATUS_LABELS } from '../labels.js'

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{STATUS_LABELS[status] ?? status}</span>
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority-${priority}`}>{PRIORITY_LABELS[priority] ?? priority}</span>
  )
}

export function Alert({ children, type = 'error' }) {
  if (!children) return null
  return <div className={`alert alert-${type}`}>{children}</div>
}

export function Loading() {
  return <div className="loading">טוען…</div>
}
