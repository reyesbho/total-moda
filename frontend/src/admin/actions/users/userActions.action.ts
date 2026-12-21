import type { User } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export interface CreateUserPayload {
  email: string
  fullName: string
  password: string
  role: 'ADMIN' | 'CAJERO'
}

export interface UpdateUserPayload {
  email?: string
  fullName?: string
  role?: 'ADMIN' | 'CAJERO'
  active?: boolean
  /** Solo se envía para cambiarla; el backend revoca las sesiones del usuario. */
  password?: string
}

export async function createUserAction(payload: CreateUserPayload): Promise<User> {
  const { data } = await totalModaApi.post<User>('/api/v1/auth/users', payload)
  return data
}

export async function updateUserAction(id: string, payload: UpdateUserPayload): Promise<User> {
  const { data } = await totalModaApi.put<User>(`/api/v1/auth/users/${id}`, payload)
  return data
}

export async function toggleUserActiveAction(id: string, active: boolean): Promise<User> {
  const { data } = await totalModaApi.patch<User>(`/api/v1/users/${id}/active`, { active })
  return data
}
