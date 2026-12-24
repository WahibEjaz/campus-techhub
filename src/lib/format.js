export const DAY = 24 * 60 * 60 * 1000

export const date = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const dateTime = at => `${date(at)}, ${new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`

export function ago(at) {
  const minutes = Math.round((Date.now() - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`
  const days = Math.round(minutes / 60 / 24)
  return days === 1 ? 'yesterday' : days < 30 ? `${days} days ago` : date(at)
}

export function left(at) {
  const hours = (at - Date.now()) / 3600000
  if (hours <= 0) return 'closed'
  if (hours < 48) return `${Math.max(1, Math.round(hours))} h left`
  return `${Math.round(hours / 24)} days left`
}

export const size = bytes => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
export const initials = name => name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase()
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

// { id: value } to [{ id, ...value }]
export const list = map => Object.entries(map ?? {}).map(([id, value]) => ({ id, ...value }))
export const newest = key => (a, b) => (b[key] ?? 0) - (a[key] ?? 0)

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert']

// What a project's status is called and how it looks
export const STATUS = {
  topic: { label: 'Topic sent', tone: 'blue' },
  'topic-approved': { label: 'Topic approved', tone: 'green' },
  submitted: { label: 'Waiting for review', tone: 'blue' },
  changes: { label: 'Changes needed', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
}
export const GRADES = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F']
export const semesters = [1, 2, 3, 4, 5, 6, 7, 8]
