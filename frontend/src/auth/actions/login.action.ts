import { totalModaApi } from '@/api/totalModa.api'
import type { LoginResponse } from '@/interfaces'

interface LoginCredentials {
  email: string
  password: string
}

export const loginAction = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  const { data } = await totalModaApi.post<LoginResponse>('/api/v1/auth/login', credentials)
  return data
}
