/** Mirrors App\Http\Resources\AuthUserResource */
export type UserType = 'super_admin' | 'staff' | 'citizen'
export type AccountStatus = 'active' | 'inactive' | 'suspended'

export interface AuthUser {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
  suffix: string | null
  full_name: string
  email: string
  username: string
  user_type: UserType
  position: string | null
  status: AccountStatus
  department: { id: number; code: string; name: string } | null
  must_change_password: boolean
  last_login_at: string | null
  roles: string[]
  permissions: string[]
}

export interface LoginPayload {
  login: string // email or username
  password: string
  remember?: boolean
}

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}
