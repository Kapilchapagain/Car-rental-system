
import { useEffect, useState } from 'react'
import { UserRound, LockKeyhole, Save } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function ProfileSettings() {
  const { user, updateProfile, changePassword } = useAuth()

  const [profile, setProfile] = useState({
    name: '',
    email: ''
  })

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  // Update form when user information changes.
  useEffect(() => {
    setProfile({
      name: user?.name || '',
      email: user?.email || ''
    })
  }, [user?.name, user?.email])

  // ============================================
  // UPDATE PROFILE
  // ============================================

  async function handleProfileSubmit(e) {
    e.preventDefault()

    setSavingProfile(true)
    setProfileError('')
    setProfileSuccess('')

    try {
      const data = await updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim()
      })

      setProfileSuccess(
        data.message || 'Profile updated successfully.'
      )

    } catch (error) {
      setProfileError(
        error.response?.data?.message ||
        'Unable to update profile.'
      )
    } finally {
      setSavingProfile(false)
    }
  }

  // ============================================
  // CHANGE PASSWORD
  // ============================================

  async function handlePasswordSubmit(e) {
    e.preventDefault()

    setPasswordError('')
    setPasswordSuccess('')

    if (passwords.newPassword.length < 6) {
      setPasswordError(
        'New password must contain at least 6 characters.'
      )
      return
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }

    setSavingPassword(true)

    try {
      const data = await changePassword(
        passwords.currentPassword,
        passwords.newPassword
      )

      setPasswordSuccess(
        data.message || 'Password changed successfully.'
      )

      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })

    } catch (error) {
      setPasswordError(
        error.response?.data?.message ||
        'Unable to change password.'
      )
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* PROFILE INFORMATION */}

      <section className="bg-white border border-gray-200 rounded-2xl p-6">

        <div className="flex items-center gap-3 mb-6">

          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <UserRound size={21} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Personal Information
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Update your name and email address.
            </p>
          </div>

        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2">
              Full Name
            </label>

            <input
              type="text"
              value={profile.name}
              onChange={e =>
                setProfile(prev => ({
                  ...prev,
                  name: e.target.value
                }))
              }
              required
              maxLength={100}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2">
              Email Address
            </label>

            <input
              type="email"
              value={profile.email}
              onChange={e =>
                setProfile(prev => ({
                  ...prev,
                  email: e.target.value
                }))
              }
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Enter your email"
            />
          </div>

          {profileError && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {profileError}
            </p>
          )}

          {profileSuccess && (
            <p className="text-sm text-green-700 bg-green-50 p-3 rounded-lg">
              {profileSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            <Save size={17} />

            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>

        </form>

      </section>

      {/* CHANGE PASSWORD */}

      <section className="bg-white border border-gray-200 rounded-2xl p-6">

        <div className="flex items-center gap-3 mb-6">

          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <LockKeyhole size={21} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Change Password
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Keep your account secure.
            </p>
          </div>

        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2">
              Current Password
            </label>

            <input
              type="password"
              value={passwords.currentPassword}
              onChange={e =>
                setPasswords(prev => ({
                  ...prev,
                  currentPassword: e.target.value
                }))
              }
              required
              autoComplete="current-password"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Enter current password"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2">
              New Password
            </label>

            <input
              type="password"
              value={passwords.newPassword}
              onChange={e =>
                setPasswords(prev => ({
                  ...prev,
                  newPassword: e.target.value
                }))
              }
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Enter new password"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-2">
              Confirm New Password
            </label>

            <input
              type="password"
              value={passwords.confirmPassword}
              onChange={e =>
                setPasswords(prev => ({
                  ...prev,
                  confirmPassword: e.target.value
                }))
              }
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Confirm new password"
            />
          </div>

          {passwordError && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="text-sm text-green-700 bg-green-50 p-3 rounded-lg">
              {passwordSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            <LockKeyhole size={17} />

            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>

        </form>

      </section>

    </div>
  )
}
