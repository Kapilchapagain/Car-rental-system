import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../../utils/api'

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

function formatDate(date) {
  if (!date) return '—'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-NP', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kathmandu'
  })
}

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600'
}

const PAYMENT_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-600',
  refunded: 'bg-purple-100 text-purple-700'
}

// Get booking count from the aggregation result
function getStatusCount(statuses, status) {
  if (Array.isArray(statuses)) {
    return Number(
      statuses.find(item => item._id === status)?.count || 0
    )
  }

  return Number(statuses?.[status] || 0)
}

// Dashboard Statistic Card
function StatCard({ icon, label, value, color, to }) {
  return (
    <Link
      to={to}
      className={`${color} rounded-2xl p-5 text-white hover:opacity-90 transition-opacity`}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-3xl">{icon}</span>

        <span className="text-xs font-semibold bg-white/20 px-2 py-1 rounded-full">
          View All →
        </span>
      </div>

      <p className="text-3xl font-black mb-1">
        {value}
      </p>

      <p className="text-sm font-medium opacity-80">
        {label}
      </p>
    </Link>
  )
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    cars: 0,
    availableCars: 0,
    orders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    users: 0,
    blogs: 0,
    totalPaidRevenue: 0,
    paidOrdersCount: 0,
    pendingPaymentAmount: 0,
    pendingPaymentsCount: 0,
    revenueByMethod: {}
  })

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchDashboard() {
      setLoading(true)
      setError('')

      try {
        const results = await Promise.allSettled([
          api.get('/cars?page=1&limit=100'),
          api.get('/orders?page=1&limit=10'),
          api.get('/orders/dashboard-stats'),
          api.get('/users?limit=1'),
          api.get('/blogs?limit=1')
        ])

        if (!active) return

        const getData = (index) =>
          results[index].status === 'fulfilled'
            ? results[index].value.data
            : null

        const carsData = getData(0)
        const ordersData = getData(1)
        const rawStatsData = getData(2)
        const usersData = getData(3)
        const blogsData = getData(4)

        // Handle either a direct response or a wrapped response
        const dashboardData =
          rawStatsData?.stats ||
          rawStatsData?.data ||
          rawStatsData ||
          {}

        // Available vehicles
        const availableCars =
          carsData?.cars?.filter(car => car.inStock === true).length || 0

        // Booking statistics
        const bookingsByStatus = dashboardData.bookingsByStatus || []

        // Update dashboard statistics
        setStats({
          cars: carsData?.total || 0,
          availableCars,

          orders: Number(
            dashboardData.totalBookings ?? ordersData?.total ?? 0
          ),

          pendingOrders: getStatusCount(
            bookingsByStatus,
            'pending'
          ),

          completedOrders: getStatusCount(
            bookingsByStatus,
            'completed'
          ),

          users: usersData?.total || 0,
          blogs: blogsData?.total || 0,

          // Financial statistics
          totalPaidRevenue: Number(
            dashboardData.totalPaidRevenue || 0
          ),

          paidOrdersCount: Number(
            dashboardData.paidOrdersCount || 0
          ),

          pendingPaymentAmount: Number(
            dashboardData.pendingPaymentAmount || 0
          ),

          pendingPaymentsCount: Number(
            dashboardData.pendingPaymentsCount || 0
          ),

          revenueByMethod: dashboardData.revenueByMethod || {}
        })

        // Recent bookings
        setOrders(ordersData?.orders || [])

        // Show an error if any request failed
        const failedRequests = results.filter(
          result => result.status === 'rejected'
        )

        if (failedRequests.length === results.length) {
          setError('Unable to load dashboard information.')
        } else if (failedRequests.length > 0) {
          setError(
            'Some dashboard information could not be loaded. Please check the backend APIs.'
          )
        }

      } catch (err) {
        console.error('Dashboard error:', err)

        if (active) {
          setError('Unable to load dashboard information.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchDashboard()

    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>

      {/* Dashboard Header */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">

        <div>
          <h1 className="text-2xl font-black text-gray-900">
            Dashboard
          </h1>

          <p className="text-sm text-gray-400 mt-1">
            Welcome to ZoomCar Administration
          </p>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="border border-gray-200 bg-white text-gray-700 text-sm font-semibold px-4 py-2 rounded-xl hover:border-red-400 transition-colors"
        >
          ↻ Refresh Dashboard
        </button>

      </div>

      {/* Error Message */}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Vehicle Statistics */}

      <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">
        Vehicle Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

        <StatCard
          icon="🚗"
          label="Total Vehicles"
          value={stats.cars}
          color="bg-red-600"
          to="/admin/cars"
        />

        <StatCard
          icon="✅"
          label="Available Vehicles"
          value={stats.availableCars}
          color="bg-green-600"
          to="/admin/cars"
        />

        <StatCard
          icon="📦"
          label="Total Bookings"
          value={stats.orders}
          color="bg-blue-600"
          to="/admin/orders"
        />

        <StatCard
          icon="⏳"
          label="Pending Bookings"
          value={stats.pendingOrders}
          color="bg-yellow-600"
          to="/admin/orders"
        />

      </div>

      {/* Platform Statistics */}

      <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">
        Platform Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

        <StatCard
          icon="🏁"
          label="Completed Rentals"
          value={stats.completedOrders}
          color="bg-indigo-600"
          to="/admin/orders"
        />

        <StatCard
          icon="👥"
          label="Total Users"
          value={stats.users}
          color="bg-teal-600"
          to="/admin/users"
        />

        <StatCard
          icon="✍️"
          label="Blog Posts"
          value={stats.blogs}
          color="bg-purple-600"
          to="/admin/blogs"
        />

      </div>

      {/* Financial Statistics */}

      <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">
        Financial Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

        <StatCard
          icon="💰"
          label="Total Paid Revenue"
          value={formatPrice(stats.totalPaidRevenue)}
          color="bg-emerald-600"
          to="/admin/orders"
        />

        <StatCard
          icon="✅"
          label="Paid Bookings"
          value={stats.paidOrdersCount}
          color="bg-cyan-600"
          to="/admin/orders"
        />

        <StatCard
          icon="⌛"
          label="Pending Payments"
          value={formatPrice(stats.pendingPaymentAmount)}
          color="bg-orange-600"
          to="/admin/orders"
        />

        <StatCard
          icon="📋"
          label="Bookings Awaiting Payment"
          value={stats.pendingPaymentsCount}
          color="bg-rose-600"
          to="/admin/orders"
        />

      </div>

      {/* Revenue by Payment Method */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">

        <h2 className="font-bold text-gray-900 mb-1">
          Revenue by Payment Method
        </h2>

        <p className="text-xs text-gray-400 mb-5">
          Revenue from successfully paid bookings
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {[
            { key: 'esewa', label: 'eSewa' },
            { key: 'khalti', label: 'Khalti' },
            { key: 'cod', label: 'Cash on Delivery' }
          ].map(method => (

            <div
              key={method.key}
              className="bg-gray-50 rounded-xl p-4"
            >
              <p className="text-sm text-gray-500 font-medium">
                {method.label}
              </p>

              <p className="text-xl font-black text-gray-900 mt-2">
                {formatPrice(
                  stats.revenueByMethod?.[method.key]?.amount
                )}
              </p>

              <p className="text-xs text-gray-400 mt-1">
                {Number(
                  stats.revenueByMethod?.[method.key]?.count || 0
                )} paid booking(s)
              </p>
            </div>

          ))}

        </div>

      </div>

      {/* Recent Bookings */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">

          <div>
            <h2 className="font-bold text-gray-900">
              Recent Bookings
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Latest customer reservations
            </p>
          </div>

          <Link
            to="/admin/orders"
            className="text-sm text-red-600 font-semibold hover:underline"
          >
            View All
          </Link>

        </div>

        {orders.length === 0 ? (

          <div className="text-center py-10 text-gray-400 text-sm">
            No bookings yet
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead className="bg-gray-50">

                <tr>
                  {[
                    'Booking ID',
                    'Customer',
                    'Vehicles',
                    'Rental Period',
                    'Total',
                    'Payment',
                    'Status'
                  ].map(heading => (

                    <th
                      key={heading}
                      className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {heading}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody className="divide-y divide-gray-50">

                {orders.map(order => (

                  <tr
                    key={order._id}
                    className="hover:bg-gray-50 transition-colors"
                  >

                    <td className="px-5 py-4 font-mono text-xs text-gray-500">
                      {order._id?.slice(-8)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {order.user?.name || 'Guest'}
                      </p>

                      <p className="text-xs text-gray-400">
                        {order.user?.email || ''}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                      {order.items?.length || 0} vehicle(s)
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-600 whitespace-nowrap">
                      {formatDate(order.rentalStartDate)}
                      {' – '}
                      {formatDate(order.rentalEndDate)}
                    </td>

                    <td className="px-5 py-4 font-bold text-gray-900 whitespace-nowrap">
                      {formatPrice(order.total)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-bold px-2 py-1 rounded-full capitalize ${
                          PAYMENT_COLORS[order.paymentStatus] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {order.paymentStatus || 'pending'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                          STATUS_COLORS[order.status] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {order.status || 'pending'}
                      </span>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  )
}