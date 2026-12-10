export type UserRole = 'admin' | 'teacher' | 'learner'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  is_active: boolean
  email_verified: boolean
  email_verified_at: string | null
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export interface UserFilters {
  page: number
  perPage: number
  search?: string
  role?: UserRole
  is_active?: boolean
  is_verified?: boolean
}

export interface CreateUserInput {
  name: string
  email: string
  password: string
  password_confirmation: string
  role: UserRole
  is_active: boolean
  email_verified: boolean
}

export interface SecurityEvent {
  id: string
  type: string
  status: string
  ip_address: string | null
  user_agent: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}
