import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/auth/store/auth.store'

interface AdminHeaderProps {
  onToggleSidebar: () => void
}

function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

export function AdminHeader({ onToggleSidebar }: AdminHeaderProps) {
  const user = useAuthStore((s) => s.user)

  return (
    <header className="bg-white border-b border-gray-200 h-16 px-6 flex items-center gap-4 shrink-0">
      <Button variant="ghost" size="icon" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        <Menu size={20} />
      </Button>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold flex items-center justify-center">
          {user ? getInitials(user.fullName) : '?'}
        </div>
        <span className="hidden sm:block text-sm font-medium text-gray-700">{user?.fullName}</span>
        {user?.role && (
          <Badge variant="secondary" className="text-xs">
            {user.role}
          </Badge>
        )}
      </div>
    </header>
  )
}
