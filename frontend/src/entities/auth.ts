import type { User } from './user'

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: 'Bearer'
  expires_in: number
  session_id: string
}

export interface AuthResponse extends AuthTokens {
  user: User
}

export interface RegisterResponse extends AuthResponse {
  verification_required: boolean
  message: string
}

export interface Session {
  session_id: string
  ip_address: string | null
  user_agent: string | null
  last_used_at: string
  expires_at: string
  is_current: boolean
}

export interface MessageResponse {
  message: string
}
