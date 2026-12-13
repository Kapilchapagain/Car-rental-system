
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Car,
  CheckCircle2,
  CalendarDays,
  Clock3,
  Users,
  FileText,
  Wallet,
  CreditCard,
  Hourglass,
  Banknote,
  ArrowUpRight,
  RefreshCw,
  LayoutDashboard
} from 'lucide-react'

import api from '../../utils/api'

// ============================================
// HELPERS
// ============================================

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
  pending: 'bg-amber-50 text-amber-700 border-amber-100',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-100',
  completed: 'bg-green-50 text-green-700 border-green-100',
  cancelled: 'bg-red-50 text-red-600 border-red-100'
}

const PAYMENT_COLORS = {
  pending: 'bg-amber-50 text-amber-700 border-amber-100',
  paid: 'bg-green-50 text-green-700 border-green-100',
  failed: 'bg-red-50 text-red-600 border-red-100',
  refunded: 'bg-purple-50 text-purple-700 border-purple-100'
}

// Icon background colors
const TONES = {
  red: 'bg-red-50 text-red-600',
  green: 'bg-green-50 text-green-600',
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  teal: 'bg-teal-50 text-teal-600',
  purple: 'bg-purple-50 text-purple-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  orange: 'bg-orange-50 text-orange-600',
  rose: 'bg-rose-50 text-rose-600'
}

function getStatusCount(statuses, status) {
  if (Array.isArray(statuses)) {
    return Number(
      statuses.find(item => item._id === status)?.count || 0
    )
  }

  return Number(statuses?.[status] || 0)
}

// ============================================
// SECTION HEADING
// ============================================

function SectionHeading({ title, description }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-semibold text-gray-900">
        {title}
      </h2>

      {description && (
        <p className="text-sm text-gray-400 mt-1">
          {description}
        </p>
      )}
    </div>
  )
}

// ============================================
// STATISTIC CARD
// ============================================

function StatCard({
  icon: Icon,
  label,
  value,
  to,
  tone = 'blue'
}) {
  return (
    <Link
      to={to}
      className="group block bg-white border border-gray-200 rounded-xl p-5 transition-all duration-200 hover:border-gray-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between">

        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${TONES[tone]}`}>
          <Icon size={21} strokeWidth={1.8} />
        </div>

        <ArrowUpRight
          size={18}
          className="text-gray-300 group-hover:text-gray-600 transition-colors"
        />

      </div>

      <div className="mt-5">

        <p className="text-sm font-medium text-gray-500">
          {label}
        </p>

        <p className="text-2xl font-bold tracking-tight text-gray-900 mt-1 break-words">
          {value}
        </p>

      </div>
    </Link>
  )
}

// ============================================
// PAYMENT REVENUE CARD
// ============================================

function RevenueCard({
  icon: Icon,
  label,
  amount,
  count,
  tone
}) {
  return (
    <div className="bg-gray-50 border border-gray-100 rounded-xl p-5 hover:bg-white hover:border-gray-200 transition-colors">

      <div className="flex items-center gap-3">

        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${TONES[tone]}`}>
          <Icon size={19} strokeWidth={1.8} />
        </div>

        <p className="text-sm font-medium text-gray-600">
          {label}
        </p>

      </div>

      <p className="text-xl font-bold text-gray-900 mt-5">
        {formatPrice(amount)}
      </p>

      <p className="text-xs text-gray-400 mt-1">
        {count} paid booking{count === 1 ? '' : 's'}
      </p>

    </div>
  )
}

// ============================================
// STATUS BADGE
// ============================================

function StatusBadge({ status, colors }) {
  const value = status || 'pending'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-semibold capitalize whitespace-nowrap ${
        colors[value] || 'bg-gray-50 text-gray-600 border-gray-100'
      }`}
    >
      {value}
    </span>
  )
}

// ============================================
// ADMIN DASHBOARD
// ============================================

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
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  // ==========================================
  // FETCH DASHBOARD DATA
  // ==========================================

  async function fetchDashboard(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const results = await Promise.allSettled([
        api.get('/cars?page=1&limit=100'),
        api.get('/orders?page=1&limit=10'),
        api.get('/orders/dashboard-stats'),
        api.get('/users?limit=1'),
        api.get('/blogs?limit=1')
      ])

      const getData = (index) =>
        results[index].status === 'fulfilled'
          ? results[index].value.data
          : null

      const carsData = getData(0)
      const ordersData = getData(1)
      const rawStatsData = getData(2)
      const usersData = getData(3)
      const blogsData = getData(4)

      const dashboardData =
        rawStatsData?.stats ||
        rawStatsData?.data ||
        rawStatsData ||
        {}

      const carList = Array.isArray(carsData?.cars)
        ? carsData.cars
        : Array.isArray(carsData)
          ? carsData
          : []

      const bookingsByStatus =
        dashboardData.bookingsByStatus || {}

      const availableCars = carList.filter(
        car => car.inStock === true
      ).length

      const userTotal =
        usersData?.total ??
        (Array.isArray(usersData) ? usersData.length : 0)

      const blogTotal =
        blogsData?.total ??
        (Array.isArray(blogsData) ? blogsData.length : 0)

      setStats({
        cars: Number(carsData?.total ?? carList.length),
        availableCars,

        orders: Number(
          dashboardData.totalBookings ??
          ordersData?.total ??
          0
        ),

        pendingOrders: getStatusCount(
          bookingsByStatus,
          'pending'
        ),

        completedOrders: getStatusCount(
          bookingsByStatus,
          'completed'
        ),

        users: Number(userTotal),
        blogs: Number(blogTotal),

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

        revenueByMethod:
          dashboardData.revenueByMethod || {}
      })

      setOrders(
        Array.isArray(ordersData?.orders)
          ? ordersData.orders
          : []
      )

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

      setError('Unable to load dashboard information.')

    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  // ==========================================
  // INITIAL LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">

        <div className="text-center">
          <div className="w-9 h-9 border-[3px] border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />

          <p className="text-sm text-gray-400 mt-4">
            Loading dashboard...
          </p>
        </div>

      </div>
    )
  }

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (
    <div className="space-y-8">

      {/* DASHBOARD HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-gray-700">
            <LayoutDashboard size={22} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Dashboard
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Overview of your ZoomCar platform
            </p>
          </div>

        </div>

        <button
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 border border-gray-200 bg-white text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>

      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* VEHICLE OVERVIEW */}

      <section>

        <SectionHeading
          title="Vehicle Overview"
          description="Current vehicle and booking information"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            icon={Car}
            label="Total Vehicles"
            value={stats.cars}
            to="/admin/cars"
            tone="red"
          />

          <StatCard
            icon={CheckCircle2}
            label="Available Vehicles"
            value={stats.availableCars}
            to="/admin/cars"
            tone="green"
          />

          <StatCard
            icon={CalendarDays}
            label="Total Bookings"
            value={stats.orders}
            to="/admin/orders"
            tone="blue"
          />

          <StatCard
            icon={Clock3}
            label="Pending Bookings"
            value={stats.pendingOrders}
            to="/admin/orders"
            tone="amber"
          />

        </div>

      </section>

      {/* PLATFORM OVERVIEW */}

      <section>

        <SectionHeading
          title="Platform Overview"
          description="Manage customers and website content"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

          <StatCard
            icon={CheckCircle2}
            label="Completed Rentals"
            value={stats.completedOrders}
            to="/admin/orders"
            tone="indigo"
          />

          <StatCard
            icon={Users}
            label="Registered Users"
            value={stats.users}
            to="/admin/users"
            tone="teal"
          />

          <StatCard
            icon={FileText}
            label="Blog Posts"
            value={stats.blogs}
            to="/admin/blogs"
            tone="purple"
          />

        </div>

      </section>

      {/* FINANCIAL OVERVIEW */}

      <section>

        <SectionHeading
          title="Financial Overview"
          description="Payment and revenue summary"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            icon={Wallet}
            label="Total Paid Revenue"
            value={formatPrice(stats.totalPaidRevenue)}
            to="/admin/orders"
            tone="emerald"
          />

          <StatCard
            icon={CreditCard}
            label="Paid Bookings"
            value={stats.paidOrdersCount}
            to="/admin/orders"
            tone="cyan"
          />

          <StatCard
            icon={Hourglass}
            label="Pending Payment Amount"
            value={formatPrice(stats.pendingPaymentAmount)}
            to="/admin/orders"
            tone="orange"
          />

          <StatCard
            icon={Banknote}
            label="Awaiting Payment"
            value={stats.pendingPaymentsCount}
            to="/admin/orders"
            tone="rose"
          />

        </div>

      </section>

      {/* REVENUE BY PAYMENT METHOD */}

      <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">

        <div className="mb-5">

          <h2 className="text-base font-semibold text-gray-900">
            Revenue by Payment Method
          </h2>

          <p className="text-sm text-gray-400 mt-1">
            Revenue from successfully paid bookings
          </p>

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          <RevenueCard
            icon={Wallet}
            label="eSewa"
            amount={stats.revenueByMethod?.esewa?.amount}
            count={Number(
              stats.revenueByMethod?.esewa?.count || 0
            )}
            tone="green"
          />

          <RevenueCard
            icon={CreditCard}
            label="Khalti"
            amount={stats.revenueByMethod?.khalti?.amount}
            count={Number(
              stats.revenueByMethod?.khalti?.count || 0
            )}
            tone="purple"
          />

          <RevenueCard
            icon={Banknote}
            label="Cash on Delivery"
            amount={stats.revenueByMethod?.cod?.amount}
            count={Number(
              stats.revenueByMethod?.cod?.count || 0
            )}
            tone="blue"
          />

        </div>

      </section>

      {/* RECENT BOOKINGS */}

      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-5 border-b border-gray-100">

          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Recent Bookings
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Latest customer reservations
            </p>
          </div>

          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-sm text-red-600 font-semibold hover:text-red-700"
          >
            View all bookings
            <ArrowUpRight size={16} />
          </Link>

        </div>

        {orders.length === 0 ? (

          <div className="text-center py-14">

            <CalendarDays
              size={34}
              className="text-gray-300 mx-auto mb-3"
            />

            <p className="text-sm font-medium text-gray-500">
              No bookings yet
            </p>

            <p className="text-xs text-gray-400 mt-1">
              New customer bookings will appear here.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead className="bg-gray-50/80">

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
                      className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {heading}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody className="divide-y divide-gray-100">

                {orders.map(order => (

                  <tr
                    key={order._id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >

                    {/* BOOKING ID */}

                    <td className="px-5 py-4">

                      <span className="font-mono text-xs font-medium text-gray-500">
                        #{order._id?.slice(-8)}
                      </span>

                    </td>

                    {/* CUSTOMER */}

                    <td className="px-5 py-4">

                      <p className="font-medium text-gray-800 whitespace-nowrap">
                        {order.user?.name || 'Guest'}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        {order.user?.email || ''}
                      </p>

                    </td>

                    {/* VEHICLES */}

                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                      {order.items?.length || 0} vehicle(s)
                    </td>

                    {/* RENTAL PERIOD */}

                    <td className="px-5 py-4 text-xs text-gray-600 whitespace-nowrap">

                      <div className="flex items-center gap-2">
                        <CalendarDays
                          size={14}
                          className="text-gray-400"
                        />

                        {formatDate(order.rentalStartDate)}
                        {' – '}
                        {formatDate(order.rentalEndDate)}
                      </div>

                    </td>

                    {/* TOTAL */}

                    <td className="px-5 py-4 font-semibold text-gray-900 whitespace-nowrap">
                      {formatPrice(order.total)}
                    </td>

                    {/* PAYMENT */}

                    <td className="px-5 py-4">

                      <div className="flex flex-col items-start gap-1.5">

                        <StatusBadge
                          status={order.paymentStatus}
                          colors={PAYMENT_COLORS}
                        />

                        <span className="text-xs text-gray-400 capitalize">
                          {order.paymentMethod || '—'}
                        </span>

                      </div>

                    </td>

                    {/* BOOKING STATUS */}

                    <td className="px-5 py-4">

                      <StatusBadge
                        status={order.status}
                        colors={STATUS_COLORS}
                      />

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        <div className="px-5 sm:px-6 py-3 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">

          <p className="text-xs text-gray-400">
            Showing {orders.length} recent booking(s)
          </p>

          <Link
            to="/admin/orders"
            className="text-xs font-semibold text-gray-600 hover:text-red-600 transition-colors"
          >
            Manage bookings →
          </Link>

        </div>

      </section>

    </div>
  )
}
