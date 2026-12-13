
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'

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

function getPaymentMethod(method) {
  const methods = {
    esewa: 'eSewa',
    khalti: 'Khalti',
    cod: 'Cash on Delivery'
  }

  return methods[method] || method || 'Not specified'
}

export default function OrdersPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function fetchOrders() {
      if (!user) {
        navigate('/login')
        return
      }

      try {
        setLoading(true)
        setError('')

        const { data } = await api.get('/orders/myorders')

        if (!cancelled) {
          setOrders(Array.isArray(data) ? data : [])
        }

      } catch (err) {
        console.error('Error fetching orders:', err)

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            'Unable to load your bookings. Please try again.'
          )
        }

      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchOrders()

    return () => {
      cancelled = true
    }
  }, [user, navigate])

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-16">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <main className="pt-16 min-h-screen bg-gray-50">

      <div className="max-w-5xl mx-auto px-4 py-10">

        {/* Page Header */}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

          <div>
            <h1 className="text-3xl font-black text-gray-900 uppercase">
              My Bookings
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              View and manage your vehicle rental bookings.
            </p>
          </div>

          <button
            onClick={() => navigate('/inventory')}
            className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-3 rounded-xl transition-colors"
          >
            Browse Vehicles
          </button>

        </div>

        {/* Error Message */}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6">
            <p className="text-sm">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="text-sm font-bold underline mt-2"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Booking Count */}

        {!error && (
          <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6">
            <p className="text-sm text-gray-500">
              Total bookings
            </p>

            <p className="text-2xl font-black text-gray-900">
              {orders.length}
            </p>
          </div>
        )}

        {/* Empty State */}

        {!error && orders.length === 0 && (
          <div className="bg-white rounded-2xl text-center py-20 px-6 shadow-sm border border-gray-100">

            <div className="text-5xl mb-4">
              🚗
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-2">
              No bookings yet
            </h2>

            <p className="text-sm text-gray-500 mb-6">
              You haven't booked any vehicles yet. Explore our collection and find a vehicle for your next journey.
            </p>

            <button
              onClick={() => navigate('/inventory')}
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
            >
              Explore Vehicles
            </button>

          </div>
        )}

        {/* Booking List */}

        {!error && orders.length > 0 && (

          <div className="space-y-6">

            {orders.map(order => {

              const dailyTotal = (order.items || []).reduce(
                (sum, item) => sum + Number(item.price || 0),
                0
              )

              return (

                <div
                  key={order._id}
                  className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100"
                >

                  {/* Booking Header */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">

                    <div>
                      <p className="text-xs text-gray-400 mb-1">
                        Booking ID
                      </p>

                      <p className="font-mono text-sm font-semibold text-gray-700 break-all">
                        {order._id}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">

                      <span
                        className={`text-xs font-bold px-3 py-1.5 rounded-full capitalize ${
                          STATUS_COLORS[order.status] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {order.status || 'Pending'}
                      </span>

                      <span
                        className={`text-xs font-bold px-3 py-1.5 rounded-full capitalize ${
                          PAYMENT_COLORS[order.paymentStatus] ||
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        Payment: {order.paymentStatus || 'Pending'}
                      </span>

                    </div>

                  </div>

                  {/* Vehicle Details */}

                  <div className="space-y-3 mb-5">

                    {order.items?.map((item, index) => (

                      <div
                        key={item._id || index}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                      >

                        <img
                          src={
                            item.car?.image ||
                            'https://placehold.co/100x75?text=Car'
                          }
                          alt={item.car?.name || 'Vehicle'}
                          className="w-20 h-16 object-cover rounded-lg"
                        />

                        <div className="flex-1 min-w-0">

                          <p className="text-sm font-bold text-gray-800">
                            {item.car
                              ? `${item.car.name} ${item.car.model || ''}`
                              : 'Vehicle information unavailable'}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            {item.car?.year || ''}
                            {item.car?.brand
                              ? ` · ${item.car.brand}`
                              : ''}
                          </p>

                          <p className="text-xs text-gray-500 mt-1">
                            Daily rental: {formatPrice(item.price)}
                          </p>

                        </div>

                      </div>

                    ))}

                  </div>

                  {/* Rental Period */}

                  <div className="bg-gray-50 rounded-xl p-4 mb-5">

                    <h3 className="text-sm font-bold text-gray-800 mb-3">
                      Rental Information
                    </h3>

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
                            ? `${order.rentalDays} ${
                                order.rentalDays === 1 ? 'day' : 'days'
                              }`
                            : 'Not available'}
                        </p>
                      </div>

                    </div>

                  </div>

                  {/* Payment Information */}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">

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
                        Booking Created
                      </p>

                      <p className="text-sm font-semibold text-gray-800">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                  </div>

                  {/* Order Total */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100">

                    <div>
                      <p className="text-xs text-gray-400">
                        Daily rental total
                      </p>

                      <p className="text-sm font-semibold text-gray-700">
                        {formatPrice(dailyTotal)} / day
                      </p>
                    </div>

                    <div className="text-left sm:text-right">

                      <p className="text-xs text-gray-400">
                        Total Rental Amount
                      </p>

                      <p className="text-2xl font-black text-gray-900">
                        {formatPrice(order.total)}
                      </p>

                    </div>

                  </div>

                </div>

              )
            })}

          </div>

        )}

      </div>

    </main>
  )
}
