
import { useState, useEffect } from 'react'
import api from '../../utils/api'

const STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled'
]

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

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

function formatDate(date) {
  if (!date) return 'Not available'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not available'
  }

  return parsedDate.toLocaleDateString('en-NP', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kathmandu'
  })
}

function formatDateTime(date) {
  if (!date) return 'Not available'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not available'
  }

  return parsedDate.toLocaleString('en-NP', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kathmandu'
  })
}

function getPaymentMethod(method) {
  const methods = {
    esewa: 'eSewa',
    khalti: 'Khalti',
    cod: 'Cash on Delivery'
  }

  return methods[method] || method || 'Not specified'
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [actionError, setActionError] = useState('')

  const PER = 10
  const totalPages = Math.max(1, Math.ceil(total / PER))

  // ============================================
  // FETCH ORDERS
  // ============================================

  useEffect(() => {
    let active = true

    async function fetchOrders() {
      setLoading(true)
      setError('')

      try {
        const params = {
          page,
          limit: PER
        }

        if (filter !== 'all') {
          params.status = filter
        }

        const { data } = await api.get('/orders', { params })

        if (active) {
          setOrders(data.orders || [])
          setTotal(data.total || 0)
        }

      } catch (err) {
        console.error('Error fetching orders:', err)

        if (active) {
          setOrders([])
          setTotal(0)
          setError(
            err.response?.data?.message ||
            'Unable to load orders. Please try again.'
          )
        }

      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchOrders()

    return () => {
      active = false
    }
  }, [page, filter])

  // ============================================
  // UPDATE BOOKING STATUS
  // ============================================

  async function updateStatus(id, status) {
    setUpdatingId(id)
    setActionError('')

    try {
      const { data } = await api.put(
        `/orders/${id}/status`,
        { status }
      )

      setOrders(prev =>
        prev.map(order =>
          order._id === id
            ? { ...order, status: data.status }
            : order
        )
      )

    } catch (err) {
      setActionError(
        err.response?.data?.message ||
        'Unable to update booking status.'
      )

    } finally {
      setUpdatingId(null)
    }
  }

  // ============================================
  // MARK COD PAYMENT AS PAID
  // ============================================

  async function markCodPaid(id) {
    setUpdatingId(id)
    setActionError('')

    try {
      const { data } = await api.put(
        `/orders/${id}/mark-paid`
      )

      setOrders(prev =>
        prev.map(order =>
          order._id === id
            ? {
                ...order,
                paymentStatus: data.paymentStatus
              }
            : order
        )
      )

    } catch (err) {
      setActionError(
        err.response?.data?.message ||
        'Unable to update payment status.'
      )

    } finally {
      setUpdatingId(null)
    }
  }

  // ============================================
  // CHANGE FILTER
  // ============================================

  function changeFilter(status) {
    setFilter(status)
    setPage(1)
    setExpanded(null)
  }

  return (
    <div>

      {/* PAGE HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">

        <div>
          <h1 className="text-2xl font-black text-gray-900">
            Booking Management
          </h1>

          <p className="text-sm text-gray-400 mt-1">
            {total} total bookings
          </p>
        </div>

      </div>

      {/* STATUS FILTER TABS */}

      <div className="flex gap-2 mb-5 flex-wrap">

        {['all', ...STATUSES].map(status => (

          <button
            key={status}
            onClick={() => changeFilter(status)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${
              filter === status
                ? 'bg-red-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-red-300'
            }`}
          >
            {status}
          </button>

        ))}

      </div>

      {/* ERROR MESSAGES */}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5 text-sm">
          {error}
        </div>
      )}

      {actionError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5 text-sm">
          {actionError}
        </div>
      )}

      {/* ORDERS CONTAINER */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {/* LOADING */}

        {loading ? (

          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : orders.length === 0 ? (

          /* EMPTY STATE */

          <div className="text-center py-16 text-gray-400">
            <p className="text-lg font-semibold">
              No bookings found
            </p>

            <p className="text-sm mt-1">
              Customer bookings will appear here.
            </p>
          </div>

        ) : (

          /* BOOKING LIST */

          <div className="divide-y divide-gray-50">

            {orders.map(order => {

              const dailyTotal = (order.items || []).reduce(
                (sum, item) => sum + Number(item.price || 0),
                0
              )

              return (

                <div
                  key={order._id}
                  className="p-5 hover:bg-gray-50 transition-colors"
                >

                  {/* BOOKING HEADER */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                    {/* CUSTOMER INFORMATION */}

                    <div>

                      <p className="font-mono text-xs text-gray-400">
                        Booking #{order._id?.slice(-10)}
                      </p>

                      <p className="font-semibold text-gray-900 mt-1">
                        {order.user?.name || 'Unknown Customer'}
                      </p>

                      <p className="text-xs text-gray-400">
                        {order.user?.email || 'No email available'}
                      </p>

                    </div>

                    {/* AMOUNT AND STATUS */}

                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">

                      <div className="sm:text-right">
                        <p className="font-black text-gray-900">
                          {formatPrice(order.total)}
                        </p>

                        <p className="text-xs text-gray-400">
                          {order.items?.length || 0} vehicle(s)
                          {order.rentalDays
                            ? ` · ${order.rentalDays} days`
                            : ''}
                        </p>
                      </div>

                      {/* BOOKING STATUS */}

                      <select
                        value={order.status}
                        disabled={updatingId === order._id}
                        onChange={e =>
                          updateStatus(order._id, e.target.value)
                        }
                        className={`text-xs font-bold px-3 py-2 rounded-xl border-2 border-transparent cursor-pointer focus:outline-none disabled:opacity-50 ${
                          STATUS_COLORS[order.status] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {STATUSES.map(status => (
                          <option
                            key={status}
                            value={status}
                            className="bg-white text-gray-800 capitalize"
                          >
                            {status}
                          </option>
                        ))}
                      </select>

                      {/* EXPAND DETAILS */}

                      <button
                        onClick={() =>
                          setExpanded(
                            expanded === order._id
                              ? null
                              : order._id
                          )
                        }
                        className="text-gray-400 hover:text-gray-700 text-sm font-semibold"
                      >
                        {expanded === order._id
                          ? '▲ Hide'
                          : '▼ Details'}
                      </button>

                    </div>

                  </div>

                  {/* EXPANDED BOOKING DETAILS */}

                  {expanded === order._id && (

                    <div className="mt-5 pt-5 border-t border-gray-100">

                      {/* VEHICLE DETAILS */}

                      <div className="mb-6">

                        <p className="text-xs font-bold text-gray-500 mb-3 uppercase">
                          Vehicles Booked
                        </p>

                        <div className="space-y-3">

                          {order.items?.map((item, index) => (

                            <div
                              key={item._id || index}
                              className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                            >

                              <img
                                src={
                                  item.car?.image ||
                                  'https://placehold.co/80x60?text=Car'
                                }
                                alt={item.car?.name || 'Vehicle'}
                                className="w-16 h-12 object-cover rounded-lg"
                              />

                              <div className="flex-1 min-w-0">

                                <p className="text-sm font-semibold text-gray-800">
                                  {item.car
                                    ? `${item.car.name} ${item.car.model || ''}`
                                    : 'Vehicle information unavailable'}
                                </p>

                                <p className="text-xs text-gray-400">
                                  {item.car?.year || ''}
                                  {item.car?.brand
                                    ? ` · ${item.car.brand}`
                                    : ''}
                                </p>

                              </div>

                              <p className="text-sm font-bold text-gray-900">
                                {formatPrice(item.price)} / day
                              </p>

                            </div>

                          ))}

                        </div>

                      </div>

                      {/* RENTAL PERIOD */}

                      <div className="bg-gray-50 rounded-xl p-4 mb-5">

                        <p className="text-xs font-bold text-gray-500 mb-3 uppercase">
                          Rental Information
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Pickup Date
                            </p>

                            <p className="text-sm font-semibold text-gray-800">
                              {formatDate(order.rentalStartDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Return Date
                            </p>

                            <p className="text-sm font-semibold text-gray-800">
                              {formatDate(order.rentalEndDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Rental Duration
                            </p>

                            <p className="text-sm font-semibold text-gray-800">
                              {order.rentalDays
                                ? `${order.rentalDays} days`
                                : 'Not available'}
                            </p>
                          </div>

                        </div>

                      </div>

                      {/* CUSTOMER CONTACT AND ADDRESS */}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-5">

                        <div>

                          <p className="text-xs font-bold text-gray-500 mb-2 uppercase">
                            Customer Contact
                          </p>

                          <p className="text-sm text-gray-700">
                            {order.user?.name || 'Unknown Customer'}
                          </p>

                          <p className="text-sm text-gray-600">
                            {order.user?.email || 'No email available'}
                          </p>

                          <p className="text-sm text-gray-600">
                            {order.shippingAddress?.phone || 'No phone provided'}
                          </p>

                        </div>

                        <div>

                          <p className="text-xs font-bold text-gray-500 mb-2 uppercase">
                            Pickup / Contact Address
                          </p>

                          <p className="text-sm text-gray-600">
                            {order.shippingAddress?.address || 'Not provided'}
                            <br />

                            {[
                              order.shippingAddress?.city,
                              order.shippingAddress?.state,
                              order.shippingAddress?.zip
                            ].filter(Boolean).join(', ') || 'Not provided'}
                          </p>

                        </div>

                      </div>

                      {/* PAYMENT DETAILS */}

                      <div className="bg-gray-50 rounded-xl p-4 mb-5">

                        <p className="text-xs font-bold text-gray-500 mb-3 uppercase">
                          Payment Information
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Payment Method
                            </p>

                            <p className="text-sm font-semibold text-gray-800">
                              {getPaymentMethod(order.paymentMethod)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Payment Status
                            </p>

                            <span
                              className={`inline-block text-xs font-bold px-3 py-1 rounded-full capitalize ${
                                PAYMENT_COLORS[order.paymentStatus] ||
                                'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {order.paymentStatus || 'Pending'}
                            </span>
                          </div>

                          <div>
                            <p className="text-xs text-gray-400 mb-1">
                              Payment Reference
                            </p>

                            <p className="text-sm font-semibold text-gray-800 break-all">
                              {order.gatewayReference || 'Not available'}
                            </p>
                          </div>

                        </div>

                        {/* MARK COD PAYMENT AS PAID */}

                        {order.paymentMethod === 'cod' &&
                         order.paymentStatus === 'pending' &&
                         ['confirmed', 'completed'].includes(order.status) && (

                          <div className="flex justify-end mt-4">

                            <button
                              type="button"
                              onClick={() => markCodPaid(order._id)}
                              disabled={updatingId === order._id}
                              className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors"
                            >
                              {updatingId === order._id
                                ? 'Updating...'
                                : 'Mark as Paid'}
                            </button>

                          </div>

                        )}

                      </div>

                      {/* ORDER SUMMARY */}

                      <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-gray-100">

                        <div>
                          <p className="text-xs text-gray-400">
                            Daily Rental Total
                          </p>

                          <p className="text-sm font-semibold text-gray-800">
                            {formatPrice(dailyTotal)} / day
                          </p>

                          <p className="text-xs text-gray-400 mt-2">
                            Booked On: {formatDateTime(order.createdAt)}
                          </p>
                        </div>

                        <div className="sm:text-right">

                          <p className="text-xs text-gray-400">
                            Total Rental Amount
                          </p>

                          <p className="text-2xl font-black text-gray-900">
                            {formatPrice(order.total)}
                          </p>

                        </div>

                      </div>

                    </div>

                  )}

                </div>

              )
            })}

          </div>

        )}

        {/* PAGINATION */}

        {!loading && totalPages > 1 && (

          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">

            <p className="text-xs text-gray-400">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">

              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:border-red-300 disabled:opacity-40 transition-all"
              >
                Prev
              </button>

              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:border-red-300 disabled:opacity-40 transition-all"
              >
                Next
              </button>

            </div>

          </div>

        )}

      </div>

    </div>
  )
}
