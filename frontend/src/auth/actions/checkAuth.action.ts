import { totalModaApi } from '@/api/totalModa.api'
import type { User } from '@/interfaces'

export const checkAuthAction = async (): Promise<User> => {
  const { data } = await totalModaApi.get<User>('/api/v1/auth/me')
  return data
}
