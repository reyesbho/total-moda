import type { User } from '@/interfaces'

/** Nombre visible de cada rol; el valor técnico (ADMIN/CAJERO) no cambia. */
export const ROLE_LABELS: Record<User['role'], string> = {
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
}
