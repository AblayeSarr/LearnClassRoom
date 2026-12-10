import { apiRequest, apiRequestWithMeta } from './apiClient'
import type { Pagination } from '../entities/api'
import type {
  CreateUserInput,
  SecurityEvent,
  User,
  UserFilters,
  UserRole,
} from '../entities/user'

export interface UserListData {
  users: User[]
  pagination: Pagination
}

export async function getUsers(
  filters: UserFilters,
  signal?: AbortSignal,
): Promise<UserListData> {
  const params = new URLSearchParams({
    page: String(filters.page),
    per_page: String(filters.perPage),
  })

  if (filters.search) params.set('search', filters.search)
  if (filters.role) params.set('role', filters.role)
  if (filters.is_active !== undefined) {
    params.set('is_active', String(filters.is_active))
  }
  if (filters.is_verified !== undefined) {
    params.set('is_verified', String(filters.is_verified))
  }

  const result = await apiRequestWithMeta<User[]>(
    `/users?${params.toString()}`,
    { signal },
  )

  if (!result.meta) {
    throw new Error('La réponse du serveur est invalide.')
  }

  return { users: result.data, pagination: result.meta }
}

export function getUser(id: string): Promise<User> {
  return apiRequest<User>(`/users/${encodeURIComponent(id)}`)
}

export function createUser(input: CreateUserInput): Promise<User> {
  return apiRequest<User>('/users', { method: 'POST', body: input })
}

export function updateUserRole(id: string, role: UserRole): Promise<User> {
  return apiRequest<User>(`/users/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    body: { role },
  })
}

export function updateUserActive(
  id: string,
  isActive: boolean,
): Promise<User> {
  return apiRequest<User>(`/users/${encodeURIComponent(id)}/active`, {
    method: 'PATCH',
    body: { is_active: isActive },
  })
}

export function deleteUser(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function revokeUserSessions(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/users/${encodeURIComponent(id)}/revoke-sessions`,
    { method: 'POST' },
  )
}

export function getUserSecurityEvents(
  id: string,
): Promise<SecurityEvent[]> {
  return apiRequest<SecurityEvent[]>(
    `/users/${encodeURIComponent(id)}/security-events`,
  )
}
