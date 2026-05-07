import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getUsersAction } from '@/admin/actions/users/getUsers.action'
import {
  createUserAction,
  updateUserAction,
  toggleUserActiveAction,
  type CreateUserPayload,
  type UpdateUserPayload,
} from '@/admin/actions/users/userActions.action'
import { extractErrorMessage } from '@/lib/api-error'

const QUERY_KEY = ['admin', 'users'] as const

export function useUsers() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: getUsersAction,
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => createUserAction(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Usuario creado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateUserPayload & { id: string }) =>
      updateUserAction(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Usuario actualizado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useToggleUserActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      toggleUserActiveAction(id, active),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Estado del usuario actualizado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
