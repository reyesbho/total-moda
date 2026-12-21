import { Outlet } from 'react-router-dom'
import { NotAuthenticatedRoute } from '@/components/custom/NotAuthenticatedRoute'

export default function AuthLayout() {
  return (
    <NotAuthenticatedRoute>
      <div className="min-h-svh bg-canvas">
        <Outlet />
      </div>
    </NotAuthenticatedRoute>
  )
}
