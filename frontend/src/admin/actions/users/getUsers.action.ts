import type { Page, User } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getUsersAction(): Promise<User[]> {
  const { data } = await totalModaApi.get<Page<User>>('/api/v1/auth/users')
  return data.content
}
