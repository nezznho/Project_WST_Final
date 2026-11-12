/** Display helpers (Philippine locale). Every function accepts null and returns "—". */

const DASH = '—'

export function formatDate(value: string | null | undefined): string {
  if (!value) return DASH
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(new Date(value.length === 10 ? value + 'T00:00:00' : value))
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return DASH
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return DASH
  const [h, m] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(h, m)
  return new Intl.DateTimeFormat('en-PH', { timeStyle: 'short' }).format(date)
}

/** "3 hours ago", "in 2 days" */
export function formatRelative(value: string | null | undefined): string {
  if (!value) return DASH
  const diff = (new Date(value).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit)
  }
  return 'just now'
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined) return DASH
  return new Intl.NumberFormat('en-PH', { maximumFractionDigits: digits }).format(value)
}

export function formatPeso(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'Free'
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value)
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return DASH
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let n = bytes
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`
}

/** "2026-11-07" in local time */
export function isoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function daysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoDate(d)
}
