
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

const REFUND_COLORS = {
  not_required: 'bg-gray-100 text-gray-600',
  pending: 'bg-orange-100 text-orange-700',
  refunded: 'bg-purple-100 text-purple-700'
}

const formatPrice = price =>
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

function formatDateTime(date) {
  if (!date) return 'Not available'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return 'Not available'
  }

  return parsed.toLocaleString('en-NP', {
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

function getRefundStatus(status) {
  const statuses = {
    not_required: 'Not Required',
    pending: 'Refund Pending',
    refunded: 'Refund Completed'
  }

  return statuses[status] || 'Not Required'
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  // Cancellation dialog
  const [cancelDialogOrder, setCancelDialogOrder] = useState(null)
  const [cancellationReason, setCancellationReason] = useState('')

  // Refund dialog
  const [refundDialogOrder, setRefundDialogOrder] = useState(null)
  const [refundReference, setRefundReference] = useState('')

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

  async function updateStatus(id, status, reason = '') {
    setUpdatingId(id)
    setActionError('')
    setSuccessMessage('')

    try {
      const { data } = await api.put(
        `/orders/${id}/status`,
        {
          status,
          cancellationReason: reason
        }
      )

      setOrders(prev =>
        prev.map(order =>
          order._id === id
            ? { ...order, ...data }
            : order
        )
      )

      if (status === 'cancelled') {
        setSuccessMessage(
          data.paymentStatus === 'paid'
            ? 'Booking cancelled. Refund is now pending.'
            : 'Booking cancelled successfully.'
        )
      } else if (status === 'confirmed') {
        setSuccessMessage('Booking confirmed successfully.')
      } else if (status === 'completed') {
        setSuccessMessage('Rental marked as completed.')
      }

      return true

    } catch (err) {
      setActionError(
        err.response?.data?.message ||
        'Unable to update booking status.'
      )

      return false

    } finally {
      setUpdatingId(null)
    }
  }

  // ============================================
  // CONFIRM BOOKING
  // ============================================

  async function confirmBooking(order) {
    await updateStatus(order._id, 'confirmed')
  }

  // ============================================
  // MARK RENTAL AS COMPLETED
  // ============================================

  async function markCompleted(order) {
    const confirmed = window.confirm(
      'Has the customer returned the vehicle? Mark this rental as completed?'
    )

    if (!confirmed) return

    await updateStatus(order._id, 'completed')
  }

  // ============================================
  // OPEN CANCELLATION DIALOG
  // ============================================

  function openCancellationDialog(order) {
    setCancellationReason('')
    setActionError('')
    setSuccessMessage('')
    setCancelDialogOrder(order)
  }

  // ============================================
  // CONFIRM BOOKING CANCELLATION
  // ============================================

  async function submitCancellation() {
    const reason = cancellationReason.trim()

    if (!reason) {
      setActionError('Please provide a cancellation reason.')
      return
    }

    if (reason.length > 500) {
      setActionError(
        'Cancellation reason cannot exceed 500 characters.'
      )
      return
    }

    const success = await updateStatus(
      cancelDialogOrder._id,
      'cancelled',
      reason
    )

    if (success) {
      setCancelDialogOrder(null)
      setCancellationReason('')
    }
  }

  // ============================================
  // MARK COD PAYMENT AS PAID
  // ============================================

  async function markCodPaid(order) {
    const confirmed = window.confirm(
      'Have you actually received the cash payment?'
    )

    if (!confirmed) return

    setUpdatingId(order._id)
    setActionError('')
    setSuccessMessage('')

    try {
      const { data } = await api.put(
        `/orders/${order._id}/mark-paid`
      )

      setOrders(prev =>
        prev.map(item =>
          item._id === order._id
            ? {
                ...item,
                ...data.order,
                paymentStatus: data.paymentStatus
              }
            : item
        )
      )

      setSuccessMessage(
        'COD payment marked as paid successfully.'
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
  // OPEN REFUND DIALOG
  // ============================================

  function openRefundDialog(order) {
    setRefundReference('')
    setActionError('')
    setSuccessMessage('')
    setRefundDialogOrder(order)
  }

  // ============================================
  // RECORD COMPLETED REFUND
  // ============================================

  async function submitRefund() {
    const reference = refundReference.trim()

    if (!reference) {
      setActionError(
        'Please enter the refund transaction reference.'
      )
      return
    }

    if (reference.length > 150) {
      setActionError(
        'Refund reference cannot exceed 150 characters.'
      )
      return
    }

    setUpdatingId(refundDialogOrder._id)
    setActionError('')
    setSuccessMessage('')

    try {
      const { data } = await api.put(
        `/orders/${refundDialogOrder._id}/mark-refunded`,
        {
          refundReference: reference
        }
      )

      setOrders(prev =>
        prev.map(order =>
          order._id === refundDialogOrder._id
            ? {
                ...order,
                ...data.order
              }
            : order
        )
      )

      setSuccessMessage('Refund recorded successfully.')

      setRefundDialogOrder(null)
      setRefundReference('')

    } catch (err) {
      setActionError(
        err.response?.data?.message ||
        'Unable to record refund.'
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
    setActionError('')
    setSuccessMessage('')
  }

  // ============================================
  // RENDER
  // ============================================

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

      {/* STATUS FILTERS */}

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

      {/* ERROR MESSAGE */}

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

      {/* SUCCESS MESSAGE */}

      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 mb-5 text-sm">
          {successMessage}
        </div>
      )}

      {/* ORDERS CONTAINER */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {loading ? (

          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : orders.length === 0 ? (

          <div className="text-center py-16 text-gray-400">
            <p className="text-lg font-semibold">
              No bookings found
            </p>

            <p className="text-sm mt-1">
              Customer bookings will appear here.
            </p>
          </div>

        ) : (

          <div className="divide-y divide-gray-50">

            {orders.map(order => {

              const dailyTotal = (order.items || []).reduce(
                (sum, item) => sum + Number(item.price || 0),
                0
              )

              const refundStatus =
                order.refundStatus || 'not_required'

              const busy = updatingId === order._id

              const canConfirm =
                order.status === 'pending' &&
                (
                  order.paymentStatus === 'paid' ||
                  (
                    order.paymentMethod === 'cod' &&
                    order.paymentStatus === 'pending'
                  )
                )

              const canMarkPaid =
                order.status === 'confirmed' &&
                order.paymentMethod === 'cod' &&
                order.paymentStatus === 'pending'

              const canComplete =
                order.status === 'confirmed' &&
                order.paymentStatus === 'paid'

              const canCancel = [
                'pending',
                'confirmed'
              ].includes(order.status)

              const canRecordRefund =
                order.status === 'cancelled' &&
                order.paymentStatus === 'paid' &&
                refundStatus === 'pending'

              return (

                <div
                  key={order._id}
                  className="p-5 hover:bg-gray-50 transition-colors"
                >

                  {/* BOOKING HEADER */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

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

                      {/* STATUS BADGE - NO DROPDOWN */}

                      <span
                        className={`text-xs font-bold px-3 py-2 rounded-xl capitalize ${
                          STATUS_COLORS[order.status] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {order.status}
                      </span>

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

                  {/* BOOKING ACTIONS */}

                  <div className="flex flex-wrap gap-2 mt-4">

                    {canConfirm && (
                      <button
                        type="button"
                        onClick={() => confirmBooking(order)}
                        disabled={busy}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {busy ? 'Updating...' : 'Confirm Booking'}
                      </button>
                    )}

                    {canMarkPaid && (
                      <button
                        type="button"
                        onClick={() => markCodPaid(order)}
                        disabled={busy}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {busy ? 'Updating...' : 'Mark as Paid'}
                      </button>
                    )}

                    {canComplete && (
                      <button
                        type="button"
                        onClick={() => markCompleted(order)}
                        disabled={busy}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        {busy ? 'Updating...' : 'Mark as Completed'}
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => openCancellationDialog(order)}
                        disabled={busy}
                        className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-lg border border-red-200 disabled:opacity-50"
                      >
                        Cancel Booking
                      </button>
                    )}

                    {order.status === 'pending' &&
                     order.paymentMethod !== 'cod' &&
                     order.paymentStatus === 'pending' && (
                      <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 px-3 py-2 rounded-lg">
                        Awaiting Online Payment
                      </span>
                    )}

                    {order.paymentStatus === 'failed' && (
                      <span className="text-xs font-semibold text-red-700 bg-red-50 px-3 py-2 rounded-lg">
                        Payment Failed
                      </span>
                    )}

                    {order.status === 'completed' && (
                      <span className="text-xs font-semibold text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                        Rental Completed
                      </span>
                    )}

                    {order.status === 'cancelled' && (
                      <span className="text-xs font-semibold text-red-700 bg-red-50 px-3 py-2 rounded-lg">
                        Booking Cancelled
                      </span>
                    )}

                  </div>

                  {/* EXPANDED DETAILS */}

                  {expanded === order._id && (

                    <div className="mt-5 pt-5 border-t border-gray-100">

                      {/* VEHICLES */}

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

                      {/* CUSTOMER CONTACT */}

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

                      {/* PAYMENT INFORMATION */}

                      <div className="bg-gray-50 rounded-xl p-4 mb-5">

                        <p className="text-xs font-bold text-gray-500 mb-3 uppercase">
                          Payment Information
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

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

                      </div>

                      {/* CANCELLATION INFORMATION */}

                      {order.status === 'cancelled' &&
                       order.cancellationReason && (

                        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-5">

                          <p className="text-xs font-bold text-red-700 uppercase mb-2">
                            Cancellation Reason
                          </p>

                          <p className="text-sm text-red-800">
                            {order.cancellationReason}
                          </p>

                        </div>

                      )}

                      {/* REFUND INFORMATION */}

                      {order.status === 'cancelled' &&
                       order.paymentStatus === 'paid' && (

                        <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 mb-5">

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                            <div>

                              <p className="text-xs font-bold text-orange-800 uppercase mb-2">
                                Refund Information
                              </p>

                              <span
                                className={`inline-block text-xs font-bold px-3 py-1 rounded-full ${
                                  REFUND_COLORS[refundStatus] ||
                                  REFUND_COLORS.not_required
                                }`}
                              >
                                {getRefundStatus(refundStatus)}
                              </span>

                            </div>

                            {canRecordRefund && (

                              <button
                                type="button"
                                onClick={() => openRefundDialog(order)}
                                disabled={busy}
                                className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
                              >
                                Record Completed Refund
                              </button>

                            )}

                          </div>

                          {order.refundReference && (
                            <p className="text-sm text-orange-900 mt-3 break-all">
                              Refund Reference: {order.refundReference}
                            </p>
                          )}

                          {order.refundProcessedAt && (
                            <p className="text-xs text-orange-800 mt-2">
                              Processed: {formatDateTime(order.refundProcessedAt)}
                            </p>
                          )}

                          {canRecordRefund && (
                            <p className="text-xs text-orange-800 mt-3">
                              Process the actual refund through the relevant payment method before recording it here.
                            </p>
                          )}

                        </div>

                      )}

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
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:border-red-300 disabled:opacity-40"
              >
                Prev
              </button>

              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:border-red-300 disabled:opacity-40"
              >
                Next
              </button>

            </div>

          </div>

        )}

      </div>

      {/* ========================================
          CANCELLATION DIALOG
      ======================================== */}

      {cancelDialogOrder && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6">

            <h2 className="text-xl font-bold text-gray-900">
              Cancel Booking
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Booking #{cancelDialogOrder._id?.slice(-10)}
            </p>

            {cancelDialogOrder.paymentStatus === 'paid' && (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mt-4">

                <p className="text-sm text-orange-800 font-semibold">
                  Payment received: {formatPrice(cancelDialogOrder.total)}
                </p>

                <p className="text-xs text-orange-700 mt-1">
                  The payment will remain Paid and the refund will become Pending.
                </p>

              </div>
            )}

            <label className="block text-sm font-semibold text-gray-700 mt-5 mb-2">
              Cancellation Reason *
            </label>

            <textarea
              value={cancellationReason}
              onChange={e => setCancellationReason(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Enter the reason for cancelling this booking..."
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-red-500 resize-none"
            />

            <p className="text-xs text-gray-400 text-right mt-1">
              {cancellationReason.length}/500
            </p>

            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-5">

              <button
                type="button"
                onClick={() => {
                  setCancelDialogOrder(null)
                  setCancellationReason('')
                  setActionError('')
                }}
                disabled={updatingId === cancelDialogOrder._id}
                className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Keep Booking
              </button>

              <button
                type="button"
                onClick={submitCancellation}
                disabled={
                  updatingId === cancelDialogOrder._id ||
                  !cancellationReason.trim()
                }
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {updatingId === cancelDialogOrder._id
                  ? 'Cancelling...'
                  : 'Confirm Cancellation'}
              </button>

            </div>

          </div>

        </div>

      )}

      {/* ========================================
          REFUND COMPLETION DIALOG
      ======================================== */}

      {refundDialogOrder && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6">

            <h2 className="text-xl font-bold text-gray-900">
              Record Completed Refund
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Booking #{refundDialogOrder._id?.slice(-10)}
            </p>

            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 mt-4">

              <p className="text-sm font-semibold text-purple-800">
                Refund Amount: {formatPrice(refundDialogOrder.total)}
              </p>

              <p className="text-xs text-purple-700 mt-1">
                Continue only after the customer has actually received the refund.
              </p>

            </div>

            <label className="block text-sm font-semibold text-gray-700 mt-5 mb-2">
              Refund Transaction Reference *
            </label>

            <input
              type="text"
              value={refundReference}
              onChange={e => setRefundReference(e.target.value)}
              maxLength={150}
              placeholder="Enter refund transaction ID or reference"
              className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-purple-500"
            />

            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">

              <button
                type="button"
                onClick={() => {
                  setRefundDialogOrder(null)
                  setRefundReference('')
                  setActionError('')
                }}
                disabled={updatingId === refundDialogOrder._id}
                className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={submitRefund}
                disabled={
                  updatingId === refundDialogOrder._id ||
                  !refundReference.trim()
                }
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {updatingId === refundDialogOrder._id
                  ? 'Saving...'
                  : 'Confirm Refund'}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}
