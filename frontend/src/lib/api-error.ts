import type { AxiosError } from 'axios'

interface ApiErrorBody {
  detail?: string
  title?: string
  status?: number
}

export function extractErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<ApiErrorBody>
  return (
    axiosError.response?.data?.detail ??
    axiosError.response?.data?.title ??
    'Error inesperado'
  )
}
