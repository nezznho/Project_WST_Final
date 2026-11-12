/** Mirrors RoleController::present() */
export interface Role {
  id: number
  name: string
  label: string
  description: string | null
  is_system: boolean
  is_locked: boolean
  users_count: number
  permissions: string[]
}

/** GET /admin/permissions (grouped by module) */
export interface PermissionGroup {
  module: string
  label: string
  permissions: { name: string; action: string; description: string }[]
}

export interface Department {
  id: number
  code: string
  name: string
  description: string | null
  is_active: boolean
  staff_count: number
}

export interface DepartmentPayload {
  code: string
  name: string
  description?: string | null
  is_active: boolean
}
