
import { useState } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  Outlet,
  Navigate
} from 'react-router-dom'

import {
  LayoutDashboard,
  Car,
  ClipboardList,
  FileText,
  Users,
  UserCircle,
  LogOut,
  Menu,
  X,
  ArrowLeft
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

// ============================================
// ADMIN MENU
// ============================================

const MENU = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Cars', to: '/admin/cars', icon: Car },
  { label: 'Orders', to: '/admin/orders', icon: ClipboardList },
  { label: 'Blog Posts', to: '/admin/blogs', icon: FileText },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'My Profile', to: '/admin/profile', icon: UserCircle }
]

// ============================================
// ADMIN LAYOUT
// ============================================

export default function AdminLayout() {
  const { user, logout, isAdmin, authLoading } = useAuth()

  const location = useLocation()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  // ============================================
  // SESSION VERIFICATION
  // ============================================

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // Redirect guests to login.
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Prevent customers from accessing admin pages.
  if (user.role !== 'admin' || !isAdmin) {
    return <Navigate to="/" replace />
  }

  // ============================================
  // LOGOUT
  // ============================================

  function handleLogout() {
    logout()
    navigate('/')
  }

  // ============================================
  // PAGE UI
  // ============================================

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* SIDEBAR */}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-gray-900 text-white flex flex-col transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:inset-auto`}
      >

        {/* LOGO */}

        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-800">

          <Link
            to="/"
            className="flex items-center gap-2 font-black text-lg"
          >
            <div className="w-7 h-7 bg-red-600 rounded-lg flex items-center justify-center">
              <span className="text-xs font-black">Z</span>
            </div>

            ZOOMCAR
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>

        </div>

        {/* NAVIGATION MENU */}

        <nav className="flex-1 px-4 py-6 space-y-1">

          {MENU.map(item => {
            const Icon = item.icon

            const active = location.pathname === item.to

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-red-600 text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <Icon size={19} strokeWidth={2} />

                {item.label}
              </Link>
            )
          })}

        </nav>

        {/* ADMIN INFORMATION */}

        <div className="px-4 py-4 border-t border-gray-800">

          <div className="flex items-center gap-3 px-4 py-2 mb-2">

            <div className="w-9 h-9 bg-red-600 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0">
              {user.name?.charAt(0).toUpperCase() || 'A'}
            </div>

            <div className="min-w-0">

              <p className="text-sm font-semibold text-white truncate">
                {user.name}
              </p>

              <p className="text-xs text-gray-400">
                Administrator
              </p>

            </div>

          </div>

          {/* LOGOUT */}

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"
          >
            <LogOut size={18} />
            Logout
          </button>

        </div>

      </aside>

      {/* MOBILE OVERLAY */}

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}

      <div className="flex-1 flex flex-col min-w-0">

        {/* TOP BAR */}

        <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between sticky top-0 z-20">

          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            aria-label="Open sidebar"
          >
            <Menu size={22} />
          </button>

          <div className="hidden lg:block">
            <p className="text-sm text-gray-500">
              Admin Panel
            </p>
          </div>

          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-red-600 font-semibold hover:underline"
          >
            <ArrowLeft size={17} />
            View Site
          </Link>

        </header>

        {/* PAGE CONTENT */}

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>

      </div>

    </div>
  )
}
