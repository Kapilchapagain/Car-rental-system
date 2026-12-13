
import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Smartphone,
  Wallet,
  Banknote,
  CheckCircle
} from 'lucide-react'

import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

// ============================================
// GET TODAY'S DATE
// ============================================

function getTodayDate() {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// ============================================
// CALCULATE RENTAL DAYS
// ============================================

function calculateRentalDays(startDate, endDate) {
  if (!startDate || !endDate || endDate <= startDate) {
    return 0
  }

  const start = Date.parse(`${startDate}T00:00:00Z`)
  const end = Date.parse(`${endDate}T00:00:00Z`)

  return (end - start) / (24 * 60 * 60 * 1000)
}

// ============================================
// CHECKOUT PAGE
// ============================================

export default function CheckoutPage() {
  const {
    cartItems,
    clearCart,
    rentalDates,
    setRentalDates
  } = useCart()

  const { user } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  // ==========================================
  // GET SAVED RENTAL DATES
  // ==========================================

  // Prefer dates passed directly from Book Now.
  // Otherwise use dates saved in CartContext.

  const selectedStartDate =
    location.state?.rentalStartDate ||
    rentalDates?.rentalStartDate ||
    ''

  const selectedEndDate =
    location.state?.rentalEndDate ||
    rentalDates?.rentalEndDate ||
    ''

  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ==========================================
  // CUSTOMER AND RENTAL FORM
  // ==========================================

  const [form, setForm] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',

    rentalStartDate: selectedStartDate,
    rentalEndDate: selectedEndDate,

    payMethod: 'khalti'
  })

  // ==========================================
  // SYNC DATES WITH CART CONTEXT
  // ==========================================

  useEffect(() => {
    if (
      selectedStartDate !== rentalDates?.rentalStartDate ||
      selectedEndDate !== rentalDates?.rentalEndDate
    ) {
      setRentalDates({
        rentalStartDate: selectedStartDate,
        rentalEndDate: selectedEndDate
      })
    }
  }, [
    selectedStartDate,
    selectedEndDate,
    rentalDates,
    setRentalDates
  ])

  // ==========================================
  // RENTAL CALCULATIONS
  // ==========================================

  const dailyTotal = cartItems.reduce(
    (sum, car) => sum + Number(car.price || 0),
    0
  )

  const rentalDays = calculateRentalDays(
    form.rentalStartDate,
    form.rentalEndDate
  )

  const estimatedTotal = dailyTotal * rentalDays

  // ==========================================
  // UPDATE FORM
  // ==========================================

  function update(e) {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value
    }))

    // Keep rental dates synchronized with CartContext.
    if (
      name === 'rentalStartDate' ||
      name === 'rentalEndDate'
    ) {
      setRentalDates({
        [name]: value
      })
    }
  }

  // ==========================================
  // PICKUP DATE CHANGE
  // ==========================================

  function handlePickupDateChange(e) {
    const value = e.target.value

    const nextEndDate =
      form.rentalEndDate &&
      form.rentalEndDate > value
        ? form.rentalEndDate
        : ''

    setForm(prev => ({
      ...prev,
      rentalStartDate: value,
      rentalEndDate: nextEndDate
    }))

    setRentalDates({
      rentalStartDate: value,
      rentalEndDate: nextEndDate
    })

    setError('')
  }

  // ==========================================
  // VALIDATE CUSTOMER DETAILS
  // ==========================================

  function continueToPayment() {
    const requiredFields = [
      'firstName',
      'lastName',
      'email',
      'phone',
      'address',
      'city',
      'state',
      'zip',
      'rentalStartDate',
      'rentalEndDate'
    ]

    const missingField = requiredFields.some(
      field => !form[field]?.trim()
    )

    if (missingField) {
      setError(
        'Please complete all details and select your rental dates.'
      )
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Please enter a valid email address.')
      return
    }

    if (form.rentalStartDate < getTodayDate()) {
      setError('Pickup date cannot be in the past.')
      return
    }

    if (form.rentalEndDate <= form.rentalStartDate) {
      setError('Return date must be after the pickup date.')
      return
    }

    setError('')
    setStep(2)
  }

  // ============================================
  // ESEWA PAYMENT REDIRECTION
  // ============================================

  function redirectToEsewa(payment) {
    if (
      !payment ||
      payment.gateway !== 'esewa' ||
      !payment.paymentUrl ||
      !payment.fields
    ) {
      throw new Error('Invalid eSewa payment information.')
    }

    const paymentForm = document.createElement('form')

    paymentForm.method = 'POST'
    paymentForm.action = payment.paymentUrl
    paymentForm.target = '_self'
    paymentForm.style.display = 'none'

    Object.entries(payment.fields).forEach(([key, value]) => {
      const input = document.createElement('input')

      input.type = 'hidden'
      input.name = key
      input.value = String(value)

      paymentForm.appendChild(input)
    })

    document.body.appendChild(paymentForm)

    paymentForm.submit()
  }

  // ============================================
  // KHALTI PAYMENT REDIRECTION
  // ============================================

  function redirectToKhalti(payment) {
    if (
      !payment ||
      payment.gateway !== 'khalti' ||
      !payment.pidx ||
      !payment.paymentUrl
    ) {
      throw new Error('Invalid Khalti payment information.')
    }

    // Validate the returned payment URL.
    const paymentUrl = new URL(payment.paymentUrl)

    const allowedHosts = [
      'test-pay.khalti.com',
      'pay.khalti.com'
    ]

    if (
      paymentUrl.protocol !== 'https:' ||
      !allowedHosts.includes(paymentUrl.hostname)
    ) {
      throw new Error('Invalid Khalti payment URL.')
    }

    // Do not clear cart here.
    // Clear it only after successful payment verification.
    window.location.assign(paymentUrl.toString())
  }

  // ============================================
  // CREATE ORDER AND PROCESS PAYMENT
  // ============================================

  async function placeOrder() {
    if (loading) return

    setLoading(true)
    setError('')

    try {
      if (cartItems.length === 0) {
        throw new Error('Your cart is empty.')
      }

      const orderData = {
        items: cartItems.map(car => ({
          car: car._id
        })),

        rentalStartDate: form.rentalStartDate,
        rentalEndDate: form.rentalEndDate,

        shippingAddress: {
          address: form.address,
          city: form.city,
          state: form.state,
          zip: form.zip,
          phone: form.phone
        },

        paymentMethod: form.payMethod
      }

      const { data } = await api.post(
        '/orders',
        orderData
      )

      // ========================================
      // CASH ON DELIVERY
      // ========================================

      if (form.payMethod === 'cod') {
        clearCart()
        setStep(3)
        return
      }

      // ========================================
      // KHALTI PAYMENT
      // ========================================

      if (form.payMethod === 'khalti') {
        redirectToKhalti(data.payment)
        return
      }

      // ========================================
      // ESEWA PAYMENT
      // ========================================

      if (form.payMethod === 'esewa') {
        redirectToEsewa(data.payment)
        return
      }

    } catch (err) {
      console.error('Checkout error:', err)

      setError(
        err.response?.data?.message ||
        err.message ||
        'Order failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // ============================================
  // EMPTY CART
  // ============================================

  if (cartItems.length === 0 && step !== 3) {
    return (
      <main className="pt-16 min-h-screen flex items-center justify-center bg-gray-50">

        <div className="text-center">

          <p className="text-xl font-bold text-gray-700 mb-4">
            Your cart is empty
          </p>

          <button
            onClick={() => navigate('/inventory')}
            className="bg-red-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-red-700 transition-colors"
          >
            Browse Cars
          </button>

        </div>

      </main>
    )
  }

  // ============================================
  // COD SUCCESS SCREEN
  // ============================================

  if (step === 3) {
    return (
      <main className="pt-16 min-h-screen bg-gray-50 flex items-center justify-center">

        <div className="bg-white rounded-3xl p-10 text-center max-w-md shadow-xl">

          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>

          <h2 className="text-2xl font-black text-gray-900 mb-2">
            Booking Placed!
          </h2>

          <p className="text-gray-500 text-sm mb-4">
            Your rental booking has been placed successfully.
            Our team will contact you shortly.
          </p>

          <p className="text-sm text-gray-600 mb-8">
            Payment: Cash on Delivery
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

        </div>

      </main>
    )
  }

  // ============================================
  // MAIN CHECKOUT PAGE
  // ============================================

  return (
    <main className="pt-16 min-h-screen bg-gray-50">

      <div className="max-w-6xl mx-auto px-4 py-10">

        <h1 className="text-3xl font-black text-gray-900 mb-8 uppercase">
          Vehicle Rental Checkout
        </h1>

        {/* PROGRESS STEPS */}

        <div className="flex items-center gap-2 mb-10">

          {[
            ['1', 'Details'],
            ['2', 'Payment'],
            ['3', 'Confirm']
          ].map(([number, label], index) => (

            <div key={number} className="flex items-center gap-2">

              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  step >= Number(number)
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-400'
                }`}
              >
                {number}
              </div>

              <span
                className={`text-sm font-medium hidden sm:block ${
                  step >= Number(number)
                    ? 'text-gray-800'
                    : 'text-gray-400'
                }`}
              >
                {label}
              </span>

              {index < 2 && (
                <div
                  className={`h-0.5 w-8 sm:w-16 ${
                    step > Number(number)
                      ? 'bg-red-600'
                      : 'bg-gray-200'
                  }`}
                />
              )}

            </div>

          ))}

        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* CHECKOUT FORM */}

          <div className="lg:col-span-2">

            {/* ================================== */}
            {/* STEP 1: CUSTOMER DETAILS */}
            {/* ================================== */}

            {step === 1 && (

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">

                <h2 className="text-lg font-bold text-gray-900 mb-6">
                  Personal Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {[
                    ['firstName', 'First Name'],
                    ['lastName', 'Last Name'],
                    ['email', 'Email Address'],
                    ['phone', 'Phone Number'],
                    ['address', 'Street Address'],
                    ['city', 'City'],
                    ['state', 'State'],
                    ['zip', 'ZIP Code']
                  ].map(([name, label]) => (

                    <div
                      key={name}
                      className={name === 'address' ? 'sm:col-span-2' : ''}
                    >

                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                        {label}
                      </label>

                      <input
                        type={
                          name === 'email'
                            ? 'email'
                            : name === 'phone'
                              ? 'tel'
                              : 'text'
                        }
                        name={name}
                        value={form[name]}
                        onChange={update}
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        placeholder={label}
                      />

                    </div>

                  ))}

                </div>

                {/* RENTAL DATES */}

                <h2 className="text-lg font-bold text-gray-900 mt-8 mb-4">
                  Rental Period
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* PICKUP DATE */}

                  <div>

                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      Pickup Date
                    </label>

                    <input
                      type="date"
                      name="rentalStartDate"
                      min={getTodayDate()}
                      value={form.rentalStartDate}
                      onChange={handlePickupDateChange}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />

                  </div>

                  {/* RETURN DATE */}

                  <div>

                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      Return Date
                    </label>

                    <input
                      type="date"
                      name="rentalEndDate"
                      min={form.rentalStartDate || getTodayDate()}
                      value={form.rentalEndDate}
                      onChange={e => {
                        update(e)
                        setError('')
                      }}
                      disabled={!form.rentalStartDate}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400"
                    />

                  </div>

                </div>

                {/* RENTAL DURATION */}

                {rentalDays > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mt-4">

                    <p className="text-sm text-green-800 font-semibold">
                      Rental Duration: {rentalDays}{' '}
                      {rentalDays === 1 ? 'day' : 'days'}
                    </p>

                    <p className="text-xs text-green-700 mt-1">
                      Estimated Rental Amount: {formatPrice(estimatedTotal)}
                    </p>

                  </div>
                )}

                {error && (
                  <p className="mt-4 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">
                    {error}
                  </p>
                )}

                <button
                  onClick={continueToPayment}
                  className="mt-6 w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors"
                >
                  Continue to Payment →
                </button>

              </div>
            )}

            {/* ================================== */}
            {/* STEP 2: PAYMENT */}
            {/* ================================== */}

            {step === 2 && (

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">

                <h2 className="text-lg font-bold text-gray-900 mb-6">
                  Payment Method
                </h2>

                {/* PAYMENT OPTIONS */}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">

                  {/* KHALTI */}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setForm(prev => ({
                        ...prev,
                        payMethod: 'khalti'
                      }))

                      setError('')
                    }}
                    className={`py-4 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                      form.payMethod === 'khalti'
                        ? 'border-purple-600 bg-purple-50 text-purple-700'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >

                    <Wallet className="w-7 h-7 mx-auto mb-2" />

                    Pay with Khalti

                    <span className="block text-xs font-normal mt-1">
                      Wallet & Banking
                    </span>

                  </button>

                  {/* ESEWA */}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setForm(prev => ({
                        ...prev,
                        payMethod: 'esewa'
                      }))

                      setError('')
                    }}
                    className={`py-4 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                      form.payMethod === 'esewa'
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >

                    <Smartphone className="w-7 h-7 mx-auto mb-2" />

                    Pay with eSewa

                    <span className="block text-xs font-normal mt-1">
                      Online Payment
                    </span>

                  </button>

                  {/* CASH ON DELIVERY */}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setForm(prev => ({
                        ...prev,
                        payMethod: 'cod'
                      }))

                      setError('')
                    }}
                    className={`py-4 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                      form.payMethod === 'cod'
                        ? 'border-red-600 bg-red-50 text-red-600'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >

                    <Banknote className="w-7 h-7 mx-auto mb-2" />

                    Cash on Delivery

                    <span className="block text-xs font-normal mt-1">
                      Pay when collected
                    </span>

                  </button>

                </div>

                {/* KHALTI INFORMATION */}

                {form.payMethod === 'khalti' && (

                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-sm text-purple-800">

                    <p className="font-bold mb-1">
                      Pay securely using Khalti
                    </p>

                    <p>
                      You will be redirected to Khalti's secure payment page.
                      Your booking will be confirmed after successful payment verification.
                    </p>

                  </div>

                )}

                {/* ESEWA INFORMATION */}

                {form.payMethod === 'esewa' && (

                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-800">

                    <p className="font-bold mb-1">
                      Pay using eSewa
                    </p>

                    <p>
                      You will be redirected to eSewa to complete your payment.
                    </p>

                  </div>

                )}

                {/* COD INFORMATION */}

                {form.payMethod === 'cod' && (

                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">

                    <p className="font-bold mb-1">
                      Cash on Delivery
                    </p>

                    <p>
                      Pay in cash when the vehicle is handed over.
                      Our team will contact you to arrange the details.
                    </p>

                  </div>

                )}

                {error && (
                  <p className="mt-4 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">
                    {error}
                  </p>
                )}

                {/* PAYMENT ACTIONS */}

                <div className="flex gap-3 mt-6">

                  <button
                    onClick={() => {
                      setError('')
                      setStep(1)
                    }}
                    disabled={loading}
                    className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-3 rounded-xl hover:border-gray-300 transition-colors disabled:opacity-50"
                  >
                    ← Back
                  </button>

                  <button
                    onClick={placeOrder}
                    disabled={loading}
                    className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
                  >
                    {loading
                      ? 'Processing...'
                      : form.payMethod === 'khalti'
                        ? 'Continue to Khalti →'
                        : form.payMethod === 'esewa'
                          ? 'Continue to eSewa →'
                          : 'Place Booking ✓'}
                  </button>

                </div>

              </div>

            )}

          </div>

          {/* ================================== */}
          {/* ORDER SUMMARY */}
          {/* ================================== */}

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-fit">

            <h2 className="text-lg font-bold text-gray-900 mb-4">
              Rental Summary
            </h2>

            <div className="space-y-3 mb-4">

              {cartItems.map(car => (

                <div
                  key={car._id}
                  className="flex items-center gap-3"
                >

                  <img
                    src={car.image || 'https://placehold.co/48x36?text=Car'}
                    alt={car.name}
                    className="w-12 h-9 object-cover rounded-lg"
                  />

                  <div className="flex-1 min-w-0">

                    <p className="text-xs font-semibold text-gray-800 truncate">
                      {car.name} {car.model}
                    </p>

                    <p className="text-xs text-gray-400">
                      {formatPrice(car.price)} / day
                    </p>

                  </div>

                </div>

              ))}

            </div>

            <div className="border-t border-gray-100 pt-4 space-y-3">

              <div className="flex justify-between text-sm text-gray-600">
                <span>Daily Rental Total</span>
                <span>{formatPrice(dailyTotal)}</span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Rental Duration</span>

                <span>
                  {rentalDays > 0
                    ? `${rentalDays} days`
                    : 'Select dates'}
                </span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Service Fee</span>
                <span>{formatPrice(0)}</span>
              </div>

              <div className="flex justify-between font-black text-gray-900 text-lg pt-3 border-t border-gray-100">

                <span>Estimated Total</span>

                <span className="text-right">
                  {rentalDays > 0
                    ? formatPrice(estimatedTotal)
                    : '—'}
                </span>

              </div>

              <p className="text-xs text-gray-400">
                Final rental amount will be calculated and verified by the server.
              </p>

            </div>

          </div>

        </div>

      </div>

    </main>
  )
}
