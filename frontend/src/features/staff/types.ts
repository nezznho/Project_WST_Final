import type { AccountStatus, UserType } from '@/features/auth/types'

/** Mirrors App\Http\Resources\Admin\StaffResource */
export interface Staff {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
  suffix: string | null
  full_name: string
  email: string
  username: string
  contact_number: string | null
  user_type: UserType
  department: { id: number; code: string; name: string } | null
  position: string | null
  employee_id: string | null
  status: AccountStatus
  is_locked: boolean
  must_change_password: boolean
  role: string | null
  direct_permissions?: string[]
  effective_permissions?: string[]
  is_self: boolean
  last_login_at: string | null
  created_at: string
}

export interface StaffPayload {
  first_name: string
  middle_name?: string | null
  last_name: string
  suffix?: string | null
  email: string
  username: string
  contact_number?: string | null
  department_id: number
  position: string
  employee_id?: string | null
  role: string
  password_mode?: 'manual' | 'invite'
  password?: string
  password_confirmation?: string
  must_change_password?: boolean
}
