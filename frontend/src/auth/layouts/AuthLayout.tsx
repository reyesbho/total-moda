import { Outlet } from 'react-router-dom'
import { NotAuthenticatedRoute } from '@/components/custom/NotAuthenticatedRoute'

export default function AuthLayout() {
  return (
    <NotAuthenticatedRoute>
      <div className="flex min-h-svh items-center justify-center bg-muted p-6 md:p-10">
        <div className="w-full max-w-sm md:max-w-3xl">
          <Outlet />
        </div>
      </div>
    </NotAuthenticatedRoute>
  )
}
