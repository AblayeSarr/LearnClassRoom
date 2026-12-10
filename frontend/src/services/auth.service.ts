import { apiRequest, API_URL, getApiSession, ApiError } from './apiClient'
import type {
  AuthResponse,
  AuthTokens,
  LoginInput,
  MessageResponse,
  RegisterInput,
  RegisterResponse,
  Session,
} from '../entities/auth'

async function rawRequest<T>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    body?: unknown
    token?: string
  } = {},
): Promise<T> {
  const headers = new Headers({
    Accept: 'application/json',
    'Content-Type': 'application/json',
  })

  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }

  const response = await fetch(`${API_URL}/auth${endpoint}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  let payload: unknown = null
  const raw = await response.text()

  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown
    } catch {
      payload = null
    }
  }

  if (
    !response.ok ||
    !payload ||
    typeof payload !== 'object' ||
    !('success' in payload) ||
    payload.success !== true ||
    !('data' in payload)
  ) {
    const errorPayload =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload.error as { message?: string; code?: string })
        : undefined

    throw new ApiError(
      errorPayload?.message ?? 'Une erreur est survenue.',
      errorPayload?.code ?? 'UNKNOWN_ERROR',
      response.status,
    )
  }

  return (payload as { data: T }).data
}

function token(): string {
  const accessToken = getApiSession()?.accessToken

  if (!accessToken) {
    throw new ApiError('Vous devez être connecté.', 'UNAUTHORIZED', 401)
  }

  return accessToken
}

export const authService = {
  register: (input: RegisterInput) =>
    rawRequest<RegisterResponse>('/register', {
      method: 'POST',
      body: input,
    }),

  login: (input: LoginInput) =>
    rawRequest<AuthResponse>('/login', {
      method: 'POST',
      body: input,
    }),

  refresh: (refreshToken: string) =>
    rawRequest<AuthTokens>('/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    }),

  logout: (refreshToken: string) =>
    rawRequest<MessageResponse>('/logout', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    }),

  me: (accessToken: string) =>
    rawRequest<import('../entities/user').User>('/me', {
      token: accessToken,
    }),

  forgotPassword: (email: string) =>
    rawRequest<MessageResponse>('/forgot-password', {
      method: 'POST',
      body: { email },
    }),

  resetPassword: (input: {
    token: string
    password: string
    password_confirmation: string
  }) =>
    rawRequest<MessageResponse>('/reset-password', {
      method: 'POST',
      body: input,
    }),

  verifyEmail: (verifyToken: string) =>
    rawRequest<MessageResponse>('/email/verify', {
      method: 'POST',
      body: { token: verifyToken },
    }),

  resendVerification: () =>
    rawRequest<MessageResponse>('/email/verification-notification', {
      method: 'POST',
    }),

  updateProfile: (name: string) =>
    apiRequest<import('../entities/user').User>('/auth/profile', {
      method: 'PATCH',
      body: { name },
    }),

  changePassword: (input: {
    current_password: string
    password: string
    password_confirmation: string
  }) =>
    apiRequest<MessageResponse>('/auth/password', {
      method: 'PATCH',
      body: input,
    }),

  changeEmail: (email: string, currentPassword: string) =>
    apiRequest<{ user: import('../entities/user').User; message: string }>(
      '/auth/email/change',
      {
        method: 'POST',
        body: { email, current_password: currentPassword },
      },
    ),

  logoutAll: () =>
    apiRequest<MessageResponse>('/auth/logout-all', { method: 'POST' }),

  listSessions: () => apiRequest<Session[]>('/auth/sessions'),

  revokeSession: (sessionId: string) =>
    apiRequest<MessageResponse>(
      `/auth/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    ),

  deleteAccount: (currentPassword: string) =>
    apiRequest<MessageResponse>('/auth/account', {
      method: 'DELETE',
      body: { current_password: currentPassword, confirmation: 'DESACTIVER' },
    }),

  currentToken: token,
}
