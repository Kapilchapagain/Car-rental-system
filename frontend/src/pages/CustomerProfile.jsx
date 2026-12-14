
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  UserRound,
  CalendarDays,
  Car,
  ArrowRight,
  Package
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import ProfileSettings from '../components/Profile/ProfileSettings'

// ============================================
// HELPERS
// ============================================

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

function formatDate(date) {
  if (!date) return 'Not available'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return 'Not available'
  }

  return parsed.toLocaleDateString('en-NP', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kathmandu'
  })
}

const STATUS_COLORS = {
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  completed: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-600'
}

const PAYMENT_COLORS = {
  pending: 'bg-amber-50 text-amber-700',
  paid: 'bg-green-50 text-green-700',
  failed: 'bg-red-50 text-red-600',
  refunded: 'bg-purple-50 text-purple-700'
}

// ============================================
// CUSTOMER PROFILE
// ============================================

export default function CustomerProfile() {
  const { user } = useAuth()

  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [orderError, setOrderError] = useState('')

  // ============================================
  // FETCH CUSTOMER BOOKINGS
  // ============================================

  useEffect(() => {
    let active = true

    async function fetchOrders() {
      setLoadingOrders(true)
      setOrderError('')

      try {
        const { data } = await api.get('/orders/myorders')

        if (!active) return

        setOrders(
          Array.isArray(data)
            ? data
            : Array.isArray(data.orders)
              ? data.orders
              : []
        )

      } catch (error) {
        console.error('Profile booking error:', error)

        if (active) {
          setOrderError(
            error.response?.data?.message ||
            'Unable to load booking history.'
          )
        }

      } finally {
        if (active) {
          setLoadingOrders(false)
        }
      }
    }

    fetchOrders()

    return () => {
      active = false
    }
  }, [])

  // ============================================
  // PROFILE UI
  // ============================================

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

      {/* PAGE HEADER */}

      <div>
        <h1 className="text-2xl font-black text-gray-900">
          My Profile
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Manage your personal information and account settings.
        </p>
      </div>

      {/* CUSTOMER INFORMATION */}

      <div className="bg-white border border-gray-200 rounded-2xl p-6">

        <div className="flex items-center gap-5">

          <div className="w-20 h-20 rounded-2xl bg-red-600 text-white flex items-center justify-center text-3xl font-black">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>

          <div className="flex-1 min-w-0">

            <h2 className="text-xl font-bold text-gray-900 truncate">
              {user?.name}
            </h2>

            <p className="text-sm text-gray-500 mt-1 break-all">
              {user?.email}
            </p>

            <span className="inline-block mt-3 bg-gray-100 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-full">
              Customer Account
            </span>

          </div>

        </div>

      </div>

      {/* PERSONAL INFORMATION AND PASSWORD */}

      <div>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Account Settings
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Update your profile or change your password.
          </p>
        </div>

        <ProfileSettings />
      </div>

      {/* BOOKING HISTORY */}

      <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-5 border-b border-gray-100">

          <div>

            <h2 className="text-lg font-bold text-gray-900">
              My Booking History
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              View your previous and current rental bookings.
            </p>

          </div>

          <Link
            to="/orders"
            className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700"
          >
            View All Orders
            <ArrowRight size={16} />
          </Link>

        </div>

        {loadingOrders ? (

          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : orderError ? (

          <div className="p-6 text-sm text-red-600">
            {orderError}
          </div>

        ) : orders.length === 0 ? (

          <div className="text-center py-14 px-6">

            <Package
              size={38}
              className="mx-auto text-gray-300 mb-3"
            />

            <h3 className="font-semibold text-gray-800">
              No bookings yet
            </h3>

            <p className="text-sm text-gray-400 mt-1 mb-5">
              Your rental bookings will appear here.
            </p>

            <Link
              to="/inventory"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2.5 rounded-xl"
            >
              Explore Vehicles
              <ArrowRight size={16} />
            </Link>

          </div>

        ) : (

          <div className="divide-y divide-gray-100">

            {orders.slice(0, 5).map(order => (

              <div
                key={order._id}
                className="p-5 sm:p-6 hover:bg-gray-50 transition-colors"
              >

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                  {/* BOOKING INFORMATION */}

                  <div className="min-w-0">

                    <p className="font-mono text-xs text-gray-400">
                      Booking #{order._id?.slice(-10)}
                    </p>

                    <div className="flex items-center gap-2 mt-2">

                      <Car
                        size={17}
                        className="text-gray-400"
                      />

                      <p className="text-sm font-semibold text-gray-900">
                        {order.items?.map(item =>
                          item.car
                            ? `${item.car.name} ${item.car.model || ''}`
                            : 'Vehicle unavailable'
                        ).join(', ') || 'No vehicle information'}
                      </p>

                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">

                      <CalendarDays size={14} />

                      {formatDate(order.rentalStartDate)}
                      {' – '}
                      {formatDate(order.rentalEndDate)}

                    </div>

                    <p className="text-xs text-gray-400 mt-2">
                      {order.rentalDays || 0} rental day(s)
                    </p>

                  </div>

                  {/* PRICE AND STATUSES */}

                  <div className="sm:text-right space-y-2">

                    <p className="text-lg font-black text-gray-900">
                      {formatPrice(order.total)}
                    </p>

                    <div className="flex flex-wrap sm:justify-end gap-2">

                      <span className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                        STATUS_COLORS[order.status] ||
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {order.status || 'pending'}
                      </span>

                      <span className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                        PAYMENT_COLORS[order.paymentStatus] ||
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {order.paymentStatus || 'pending'}
                      </span>

                    </div>

                    <p className="text-xs text-gray-400 capitalize">
                      Payment: {order.paymentMethod || 'Not specified'}
                    </p>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {/* BOOKING FOOTER */}

        {orders.length > 5 && (

          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">

            <Link
              to="/orders"
              className="text-sm font-semibold text-red-600 hover:text-red-700"
            >
              View all {orders.length} bookings
              <ArrowRight size={15} className="inline ml-1" />
            </Link>

          </div>

        )}

      </section>

    </div>
  )
}
