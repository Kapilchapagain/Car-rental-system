
import { useNavigate, useSearchParams } from 'react-router-dom'

export default function PaymentFailedPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const orderId = searchParams.get('orderId')

  return (
    <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-12">

      <div className="bg-white rounded-3xl p-8 sm:p-10 text-center max-w-md w-full shadow-xl">

        {/* Failure Icon */}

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
          Payment Not Completed
        </h2>

        <p className="text-gray-500 text-sm mb-6">
          Your eSewa payment was not completed.
          You can return to checkout and try again.
        </p>

        {orderId && (
          <p className="text-xs text-gray-400 mb-6 break-all">
            Order Reference: {orderId}
          </p>
        )}

        {/* Actions */}

        <div className="flex flex-col gap-3">

          <button
            onClick={() => navigate('/checkout')}
            className="w-full bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 transition-colors"
          >
            Return to Checkout
          </button>

          <button
            onClick={() => navigate('/orders')}
            className="w-full border-2 border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-colors"
          >
            View My Orders
          </button>

          <button
            onClick={() => navigate('/')}
            className="w-full text-gray-500 font-semibold py-2 hover:text-red-600 transition-colors"
          >
            Back to Home
          </button>

        </div>

      </div>

    </main>
  )
}
