import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge Tailwind class names, letting later classes win (shadcn/ui helper). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** "Juan Dela Cruz" -> "JD" (for avatars) */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((ch) => /[A-Za-z]/.test(ch))
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

/** Human-friendly date-time in Philippine locale, e.g. "Nov 7, 2026, 8:30 AM". */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

/** "super_admin" -> "Super Admin" */
export function humanize(value: string): string {
  return value.replace(/[_.-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}
