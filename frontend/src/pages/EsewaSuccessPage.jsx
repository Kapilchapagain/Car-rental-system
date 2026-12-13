
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import api from '../utils/api'

export default function EsewaSuccessPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { clearCart } = useCart()

  const [status, setStatus] = useState('verifying')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const verificationStarted = useRef(false)

  const paymentData = searchParams.get('data')

  useEffect(() => {
    if (!paymentData) {
      setStatus('failed')
      setError('Payment response was not received from eSewa.')
      return
    }

    if (verificationStarted.current) return

    verificationStarted.current = true

    async function verifyPayment() {
      try {
        // Send eSewa response to backend for verification
        const { data } = await api.post(
          '/orders/verify-esewa',
          { data: paymentData }
        )

        if (data.paymentStatus !== 'paid') {
          throw new Error('Payment has not been confirmed.')
        }

        // Clear cart only after successful verification
        clearCart()

        setStatus('success')

      } catch (err) {
        console.error('Payment verification error:', err)

        setError(
          err.response?.data?.message ||
          err.message ||
          'Payment verification failed.'
        )

        setStatus('failed')
      }
    }

    verifyPayment()

  }, [paymentData, clearCart, attempt])

  function retryVerification() {
    verificationStarted.current = false
    setError('')
    setStatus('verifying')
    setAttempt(prev => prev + 1)
  }

  return (
    <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-12">

      <div className="bg-white rounded-3xl p-8 sm:p-10 text-center max-w-md w-full shadow-xl">

        {/* VERIFYING */}

        {status === 'verifying' && (
          <>
            <div className="w-20 h-20 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin mx-auto mb-6" />

            <h2 className="text-2xl font-black text-gray-900 mb-2">
              Verifying Payment
            </h2>

            <p className="text-gray-500 text-sm">
              Please wait while we confirm your eSewa transaction.
              Do not close this page.
            </p>
          </>
        )}

        {/* SUCCESS */}

        {status === 'success' && (
          <>
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">

              <svg
                className="w-10 h-10 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 13l4 4L19 7"
                />
              </svg>

            </div>

            <h2 className="text-2xl font-black text-gray-900 mb-2">
              Payment Successful!
            </h2>

            <p className="text-gray-500 text-sm mb-8">
              Your eSewa payment has been verified successfully.
              Your ZoomCar order is confirmed.
            </p>

            <div className="flex gap-3">

              <button
                onClick={() => navigate('/orders')}
                className="flex-1 border-2 border-red-600 text-red-600 font-bold py-3 rounded-xl hover:bg-red-50 transition-colors"
              >
                View Orders
              </button>

              <button
                onClick={() => navigate('/')}
                className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition-colors"
              >
                Home
              </button>

            </div>
          </>
        )}

        {/* FAILED */}

        {status === 'failed' && (
          <>
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">

              <svg
                className="w-10 h-10 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>

            </div>

            <h2 className="text-2xl font-black text-gray-900 mb-2">
              Payment Verification Failed
            </h2>

            <p className="text-gray-500 text-sm mb-6">
              {error}
            </p>

            {paymentData && (
              <button
                onClick={retryVerification}
                className="w-full bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition-colors mb-3"
              >
                Retry Verification
              </button>
            )}

            <button
              onClick={() => navigate('/orders')}
              className="w-full border-2 border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              View Orders
            </button>
          </>
        )}

      </div>

    </main>
  )
}
