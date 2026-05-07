import type { DashboardStats } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getDashboardStatsAction(): Promise<DashboardStats> {
  const { data } = await totalModaApi.get<DashboardStats>('/api/v1/reports/dashboard')
  return data
}
