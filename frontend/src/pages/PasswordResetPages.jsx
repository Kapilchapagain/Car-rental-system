
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Eye, EyeOff, Mail, LockKeyhole } from 'lucide-react'
import api from '../utils/api'

// ============================================
// SHARED PASSWORD RECOVERY LAYOUT
// ============================================

function RecoveryLayout({ title, subtitle, children }) {
  return (
    <main className="pt-16 min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">

          <Link
            to="/"
            className="inline-flex items-center gap-2 font-black text-2xl text-gray-900 mb-4"
          >
            <div className="w-9 h-9 bg-red-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-black">Z</span>
            </div>
            ZOOMCAR
          </Link>

          <h1 className="text-2xl font-black text-gray-900">
            {title}
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            {subtitle}
          </p>

        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {children}
        </div>

      </div>
    </main>
  )
}

// ============================================
// FORGOT PASSWORD PAGE
// ============================================

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { data } = await api.post(
        '/auth/forgot-password',
        { email: email.trim() }
      )

      setSuccess(
        data.message ||
        'If an account exists with this email, a password reset link has been sent.'
      )

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to process your request. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <RecoveryLayout
      title="Forgot Password?"
      subtitle="Enter your registered email to reset your password."
    >

      <form onSubmit={handleSubmit} className="space-y-5">

        <div>

          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Email Address
          </label>

          <div className="relative">

            <Mail
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@email.com"
              className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />

          </div>

        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">
            {error}
          </p>
        )}

        {success && (
          <p className="text-sm text-green-700 bg-green-50 px-4 py-3 rounded-xl">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Remember your password?{' '}
          <Link
            to="/login"
            className="text-red-600 font-semibold hover:underline"
          >
            Back to Login
          </Link>
        </p>

      </form>

    </RecoveryLayout>
  )
}

// ============================================
// RESET PASSWORD PAGE
// ============================================

export function ResetPasswordPage() {
  const { token } = useParams()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: ''
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function update(e) {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (form.newPassword.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const { data } = await api.post(
        `/auth/reset-password/${token}`,
        {
          newPassword: form.newPassword
        }
      )

      setSuccess(
        data.message ||
        'Password reset successfully.'
      )

      setForm({
        newPassword: '',
        confirmPassword: ''
      })

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to reset password. Your link may have expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <RecoveryLayout
      title="Reset Password"
      subtitle="Create a new password for your ZoomCar account."
    >

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* NEW PASSWORD */}

        <div>

          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            New Password
          </label>

          <div className="relative">

            <LockKeyhole
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              name="newPassword"
              type={showPassword ? 'text' : 'password'}
              value={form.newPassword}
              onChange={update}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Enter new password"
              className="w-full border border-gray-200 rounded-xl pl-11 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />

            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>

          </div>

        </div>

        {/* CONFIRM PASSWORD */}

        <div>

          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Confirm New Password
          </label>

          <div className="relative">

            <LockKeyhole
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              name="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={update}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Confirm new password"
              className="w-full border border-gray-200 rounded-xl pl-11 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />

            <button
              type="button"
              onClick={() => setShowConfirm(prev => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
            >
              {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>

          </div>

        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">
            {error}
          </p>
        )}

        {success && (
          <p className="text-sm text-green-700 bg-green-50 px-4 py-3 rounded-xl">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || Boolean(success)}
          className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
        >
          {loading ? 'Resetting Password...' : 'Reset Password'}
        </button>

        <p className="text-center text-sm text-gray-500">
          <Link
            to="/login"
            className="text-red-600 font-semibold hover:underline"
          >
            Back to Login
          </Link>
        </p>

      </form>

    </RecoveryLayout>
  )
}
