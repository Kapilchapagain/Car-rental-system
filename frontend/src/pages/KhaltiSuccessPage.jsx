
import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  ClipboardList
} from 'lucide-react'

import api from '../utils/api'
import { useCart } from '../context/CartContext'

export default function KhaltiSuccessPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const { clearCart } = useCart()

  const pidx = searchParams.get('pidx')

  // Khalti sends this as a browser callback parameter.
  // It is informational only; backend verification is authoritative.
  const callbackStatus = searchParams.get('status')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paymentResult, setPaymentResult] = useState(null)

  // ============================================
  // VERIFY KHALTI PAYMENT
  // ============================================

  async function verifyPayment() {
    if (!pidx) {
      setError('Khalti payment ID is missing.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    setPaymentResult(null)

    try {
      const { data } = await api.post(
        '/orders/verify-khalti',
        { pidx }
      )

      setPaymentResult(data)

      // Clear cart only when booking is confirmed
      if (
        data.paymentStatus === 'paid' &&
        data.bookingConfirmed === true
      ) {
        clearCart()
      }

    } catch (err) {
      console.error('Khalti verification error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to verify your Khalti payment. Please try again.'
      )

      // A completed-looking callback is not proof of payment.
      // Do not clear the cart on verification errors.
    } finally {
      setLoading(false)
    }
  }

  // ============================================
  // VERIFY PAYMENT WHEN PAGE OPENS
  // ============================================

  useEffect(() => {
    verifyPayment()
  }, [pidx])

  // ============================================
  // VERIFYING SCREEN
  // ============================================

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">

        <div className="bg-white rounded-2xl shadow-sm p-8 text-center max-w-md w-full">

          <Loader2 className="w-14 h-14 text-purple-600 animate-spin mx-auto mb-5" />

          <h1 className="text-xl font-black text-gray-900 mb-2">
            Verifying Your Payment
          </h1>

          <p className="text-sm text-gray-500">
            Please wait while we verify your transaction with Khalti.
          </p>

          <p className="text-xs text-gray-400 mt-4">
            Please do not close this page.
          </p>

        </div>

      </main>
    )
  }

  // ============================================
  // SUCCESS SCREEN
  // ============================================

  if (
    paymentResult?.paymentStatus === 'paid' &&
    paymentResult?.bookingConfirmed === true
  ) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">

        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 text-center max-w-md w-full">

          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />

          <h1 className="text-2xl font-black text-gray-900 mb-3">
            Payment Successful!
          </h1>

          <p className="text-sm text-gray-500 mb-6">
            Your Khalti payment has been verified and your vehicle rental booking is confirmed.
          </p>

          <div className="bg-green-50 rounded-xl p-4 mb-6">

            <p className="text-sm font-semibold text-green-800">
              Booking Confirmed
            </p>

            <p className="text-xs text-green-700 mt-1">
              Your booking is now available in My Orders.
            </p>

          </div>

          <button
            onClick={() => navigate('/orders')}
            className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors"
          >
            <ClipboardList size={19} />
            View My Bookings
          </button>

          <button
            onClick={() => navigate('/')}
            className="w-full text-gray-500 hover:text-gray-800 font-semibold text-sm mt-4"
          >
            Back to Home
          </button>

        </div>

      </main>
    )
  }

  // ============================================
  // PAYMENT RECEIVED, BOOKING NOT CONFIRMED
  // ============================================

  if (paymentResult?.requiresRefundReview) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">

        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 text-center max-w-md w-full">

          <AlertTriangle className="w-20 h-20 text-orange-500 mx-auto mb-6" />

          <h1 className="text-2xl font-black text-gray-900 mb-3">
            Payment Received
          </h1>

          <p className="text-sm text-gray-500 mb-6">
            Your payment was successful, but your rental reservation has expired or been cancelled.
          </p>

          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">

            <p className="text-sm font-bold text-orange-800">
              Booking Not Confirmed
            </p>

            <p className="text-xs text-orange-700 mt-2">
              Please contact ZoomCar support to resolve your payment or arrange a refund. Do not make another payment for this booking.
            </p>

          </div>

          <button
            onClick={() => navigate('/orders')}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors"
          >
            View My Orders
          </button>

          <button
            onClick={() => navigate('/contact')}
            className="w-full text-gray-500 hover:text-gray-800 font-semibold text-sm mt-4"
          >
            Contact Support
          </button>

        </div>

      </main>
    )
  }

  // ============================================
  // PAYMENT PENDING
  // ============================================

  if (paymentResult?.paymentStatus === 'pending') {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">

        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 text-center max-w-md w-full">

          <Clock className="w-20 h-20 text-yellow-500 mx-auto mb-6" />

          <h1 className="text-2xl font-black text-gray-900 mb-3">
            Payment Pending
          </h1>

          <p className="text-sm text-gray-500 mb-6">
            Khalti has not confirmed your payment yet. Your booking is not confirmed.
          </p>

          <button
            onClick={verifyPayment}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors"
          >
            Check Payment Again
          </button>

          <button
            onClick={() => navigate('/orders')}
            className="w-full text-gray-500 hover:text-gray-800 font-semibold text-sm mt-4"
          >
            View My Orders
          </button>

        </div>

      </main>
    )
  }

  // ============================================
  // PAYMENT FAILED / VERIFICATION ERROR
  // ============================================

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">

      <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 text-center max-w-md w-full">

        <XCircle className="w-20 h-20 text-red-500 mx-auto mb-6" />

        <h1 className="text-2xl font-black text-gray-900 mb-3">
          Payment Not Confirmed
        </h1>

        <p className="text-sm text-gray-500 mb-6">
          {error || 'Your Khalti payment could not be confirmed.'}
        </p>

        {callbackStatus && (
          <p className="text-xs text-gray-400 mb-4">
            Callback status: {callbackStatus}
          </p>
        )}

        {pidx && (
          <button
            onClick={verifyPayment}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl transition-colors"
          >
            Retry Verification
          </button>
        )}

        <button
          onClick={() => navigate('/orders')}
          className="w-full border border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-colors mt-3"
        >
          View My Orders
        </button>

        <button
          onClick={() => navigate('/')}
          className="flex items-center justify-center gap-2 w-full text-gray-500 hover:text-gray-800 font-semibold text-sm mt-4"
        >
          <ArrowLeft size={17} />
          Back to Home
        </button>

      </div>

    </main>
  )
}
