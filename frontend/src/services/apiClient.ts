import type { ApiFailure, Pagination } from '../entities/api'
import type { AuthTokens } from '../entities/auth'

export const API_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface ApiRequestOptions {
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal
  auth?: boolean
  retry?: boolean
}

export interface AuthSession {
  accessToken: string | null
  refreshToken: string | null
}

interface AuthHandlers {
  getSession: () => AuthSession | null
  refresh: (refreshToken: string) => Promise<AuthTokens>
  onTokens: (tokens: AuthTokens) => void
  onSessionLost: () => void
}

let handlers: AuthHandlers = {
  getSession: () => null,
  refresh: async () => {
    throw new Error('Client API non initialisé.')
  },
  onTokens: () => undefined,
  onSessionLost: () => undefined,
}

export function configureApiClient(next: AuthHandlers): void {
  handlers = next
}

export function getApiSession(): AuthSession | null {
  return handlers.getSession()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly details: unknown
  readonly requestId: string

  constructor(
    message: string,
    code: string,
    status: number,
    details?: unknown,
    requestId = '',
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
    this.requestId = requestId
  }
}

function toApiError(payload: unknown, status: number): ApiError {
  if (isRecord(payload) && isRecord(payload.error)) {
    const error = payload.error as ApiFailure['error']

    return new ApiError(
      typeof error.message === 'string'
        ? error.message
        : 'Une erreur est survenue.',
      typeof error.code === 'string' ? error.code : 'UNKNOWN_ERROR',
      status,
      error.details,
      typeof payload.request_id === 'string'
        ? payload.request_id
        : undefined,
    )
  }

  return new ApiError(
    'Une erreur est survenue. Veuillez réessayer.',
    'UNKNOWN_ERROR',
    status,
  )
}

const REFRESHABLE_CODES = [
  'UNAUTHORIZED',
  'SESSION_REVOKED',
  'TOKEN_EXPIRED',
]
const FATAL_CODES = [
  'TOKEN_REUSE_DETECTED',
  'SESSION_REVOKED',
  'ACCOUNT_DISABLED',
]

let refreshPromise: Promise<AuthTokens> | null = null

function refreshSession(refreshToken: string): Promise<AuthTokens> {
  if (!refreshPromise) {
    refreshPromise = handlers
      .refresh(refreshToken)
      .then((tokens) => {
        handlers.onTokens(tokens)
        return tokens
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<{ data: T; meta?: Pagination }> {
  const headers = new Headers({ Accept: 'application/json' })

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const session = handlers.getSession()

  if (
    options.auth !== false &&
    session?.accessToken &&
    !headers.has('Authorization')
  ) {
    headers.set('Authorization', `Bearer ${session.accessToken}`)
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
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

  if (!response.ok) {
    const error = toApiError(payload, response.status)
    const canRefresh =
      options.auth !== false &&
      !options.retry &&
      error.status === 401 &&
      REFRESHABLE_CODES.includes(error.code) &&
      Boolean(session?.refreshToken)

    if (canRefresh && session?.refreshToken) {
      try {
        await refreshSession(session.refreshToken)
        return await apiRequestWithMeta<T>(path, {
          ...options,
          retry: true,
        })
      } catch (refreshError) {
        handlers.onSessionLost()
        throw refreshError
      }
    }

    if (error.status === 401 && FATAL_CODES.includes(error.code)) {
      handlers.onSessionLost()
    }

    throw error
  }

  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !('data' in payload)
  ) {
    throw new ApiError(
      'La réponse du serveur est invalide.',
      'INVALID_RESPONSE',
      response.status,
    )
  }

  return {
    data: payload.data as T,
    meta: isRecord(payload.meta)
      ? (payload.meta as unknown as Pagination)
      : undefined,
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const result = await apiRequestWithMeta<T>(path, options)
  return result.data
}

function collectFieldErrors(details: unknown): string[] {
  if (!isRecord(details)) return []

  const messages: string[] = []

  if (Array.isArray(details.formErrors)) {
    for (const message of details.formErrors) {
      if (typeof message === 'string') messages.push(message)
    }
  }

  if (isRecord(details.fieldErrors)) {
    for (const fieldMessages of Object.values(details.fieldErrors)) {
      if (!Array.isArray(fieldMessages)) continue

      for (const message of fieldMessages) {
        if (typeof message === 'string') messages.push(message)
      }
    }
  }

  return [...new Set(messages)]
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const details = collectFieldErrors(error.details)

    if (details.length > 0) {
      return details.join(' ')
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Une erreur est survenue. Veuillez réessayer.'
}
