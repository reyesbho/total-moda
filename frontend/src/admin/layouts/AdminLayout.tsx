import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminSidebar } from '@/admin/components/AdminSidebar'
import { AdminHeader } from '@/admin/components/AdminHeader'

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="bg-gray-50 flex h-screen overflow-hidden">
      <AdminSidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <AdminHeader onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
