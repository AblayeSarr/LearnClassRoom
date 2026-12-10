import type {
  AuthResponse,
  LoginInput,
  RegisterInput,
  RegisterResponse,
} from '../entities/auth'
import type { User } from '../entities/user'

export interface AuthContextValue {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (input: LoginInput) => Promise<AuthResponse>
  register: (input: RegisterInput) => Promise<RegisterResponse>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateUser: (user: User) => void
  clearSession: () => void
}
