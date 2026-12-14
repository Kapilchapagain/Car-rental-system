
import { ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import ProfileSettings from '../../components/Profile/ProfileSettings'

export default function AdminProfile() {
  const { user } = useAuth()

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* PAGE HEADER */}

      <div>
        <h1 className="text-2xl font-black text-gray-900">
          Administrator Profile
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Manage your administrator account and security settings.
        </p>
      </div>

      {/* ADMIN ACCOUNT CARD */}

      <div className="bg-white border border-gray-200 rounded-2xl p-6">

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">

          <div className="w-20 h-20 rounded-2xl bg-red-600 text-white flex items-center justify-center text-3xl font-black">
            {user?.name?.charAt(0).toUpperCase() || 'A'}
          </div>

          <div className="flex-1">

            <h2 className="text-xl font-bold text-gray-900">
              {user?.name}
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              {user?.email}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3">

              <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 text-xs font-bold px-3 py-1.5 rounded-full">
                <ShieldCheck size={14} />
                Administrator
              </span>

              <span className="text-xs text-gray-400">
                Protected account
              </span>

            </div>

          </div>

          <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 rounded-xl px-4 py-3">
            <UserRound size={17} />
            Admin Account
          </div>

        </div>

      </div>

      {/* PROFILE AND PASSWORD SETTINGS */}

      <ProfileSettings />

    </div>
  )
}
