
import { useEffect, useState } from 'react'
import {
  useParams,
  useNavigate,
  useSearchParams
} from 'react-router-dom'

import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Fuel,
  Gauge,
  Settings2
} from 'lucide-react'

import api from '../utils/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

function formatDate(date) {
  if (!date) return ''

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    'en-NP',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }
  )
}

export default function CarDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const { addToCart } = useCart()
  const { user } = useAuth()

  const isAdmin = user?.role === 'admin'

  // Rental dates passed from Inventory
  const rentalStartDate = searchParams.get('rentalStartDate')
  const rentalEndDate = searchParams.get('rentalEndDate')

  const hasRentalDates = Boolean(
    rentalStartDate && rentalEndDate
  )

  const [car, setCar] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // ============================================
  // FETCH VEHICLE AND CHECK AVAILABILITY
  // ============================================

  useEffect(() => {
    let cancelled = false

    async function fetchCar() {
      try {
        setLoading(true)
        setError('')

        const params = {}

        if (hasRentalDates) {
          params.rentalStartDate = rentalStartDate
          params.rentalEndDate = rentalEndDate
        }

        const { data } = await api.get(
          `/cars/${id}`,
          { params }
        )

        if (!cancelled) {
          setCar(data)
        }

      } catch (err) {
        console.error('Error fetching vehicle:', err)

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            'Unable to load vehicle information.'
          )
        }

      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchCar()

    return () => {
      cancelled = true
    }

  }, [
    id,
    rentalStartDate,
    rentalEndDate,
    hasRentalDates
  ])

  // ============================================
  // LOADING
  // ============================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-16">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // ============================================
  // ERROR
  // ============================================

  if (error || !car) {
    return (
      <main className="min-h-screen pt-24 px-4 bg-gray-50">

        <div className="max-w-md mx-auto bg-white rounded-xl border border-gray-200 p-8 text-center">

          <p className="text-red-600 font-semibold">
            {error || 'Vehicle not found.'}
          </p>

          <button
            onClick={() => navigate('/inventory')}
            className="mt-5 bg-red-600 text-white px-5 py-2.5 rounded-lg font-semibold"
          >
            Back to Inventory
          </button>

        </div>

      </main>
    )
  }

  // ============================================
  // AVAILABILITY
  // ============================================

  const isAvailable = car.availabilityChecked
    ? car.isAvailable === true
    : car.inStock === true

  // ============================================
  // VEHICLE SPECIFICATIONS
  // ============================================

  const specs = [
    {
      label: 'Brand',
      value: car.brand
    },
    {
      label: 'Model',
      value: car.model
    },
    {
      label: 'Year',
      value: car.year
    },
    {
      label: 'Condition',
      value: car.condition
    },
    {
      label: 'Fuel Type',
      value: car.fuel
    },
    {
      label: 'Transmission',
      value: car.transmission
    },
    {
      label: 'Mileage',
      value: car.mileage
    },
    {
      label: 'Body Type',
      value: car.type
    }
  ]

  // ============================================
  // ADD TO CART
  // ============================================

  function handleAddToCart() {
    if (!isAvailable || isAdmin) return

    addToCart(car)
  }

  function handleBookNow() {
  if (!isAvailable || isAdmin) return

  addToCart(car)

  navigate('/checkout', {
    state: {
      rentalStartDate: rentalStartDate || '',
      rentalEndDate: rentalEndDate || ''
    }
  })
}

  // ============================================
  // UI
  // ============================================

  return (
    <main className="pt-16 min-h-screen bg-gray-50">

      <div className="max-w-6xl mx-auto px-4 py-10">

        {/* BACK BUTTON */}

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 mb-6 transition-colors"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

          {/* VEHICLE IMAGE */}

          <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">

            <img
              src={
                car.image ||
                'https://placehold.co/600x400?text=No+Image'
              }
              alt={`${car.name} ${car.model || ''}`}
              className="w-full h-80 object-cover"
            />

            <div className="p-4 flex flex-wrap gap-2">

              <span
                className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                  car.condition === 'New'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {car.condition || 'Used'}
              </span>

              <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-blue-50 text-blue-600">
                {car.type}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${
                  isAvailable
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-600'
                }`}
              >
                {isAvailable ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <XCircle size={14} />
                )}

                {isAvailable ? 'Available' : 'Unavailable'}
              </span>

            </div>

          </div>

          {/* VEHICLE DETAILS */}

          <div>

            <h1 className="text-3xl font-black text-gray-900 mb-1">
              {car.name}
            </h1>

            <p className="text-gray-500 text-sm mb-5">
              {car.year} · {car.brand} · {car.model}
            </p>

            {/* PRICE */}

            <div className="mb-6">

              <span className="text-4xl font-black text-gray-900">
                {formatPrice(car.price)}
              </span>

              <span className="text-gray-400 text-sm ml-2">
                / day
              </span>

            </div>

            {/* SELECTED RENTAL DATES */}

            {hasRentalDates && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5">

                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Selected Rental Period
                </p>

                <div className="flex items-center gap-2 text-sm text-gray-600">

                  <span>
                    {formatDate(rentalStartDate)}
                  </span>

                  <span>—</span>

                  <span>
                    {formatDate(rentalEndDate)}
                  </span>

                </div>

              </div>
            )}

            {/* AVAILABILITY MESSAGE */}

            <div
              className={`rounded-xl p-4 mb-6 text-sm ${
                isAvailable
                  ? 'bg-green-50 border border-green-100 text-green-800'
                  : 'bg-red-50 border border-red-100 text-red-700'
              }`}
            >

              <p className="font-semibold">
                {isAvailable
                  ? 'This vehicle is available.'
                  : 'This vehicle is currently unavailable.'}
              </p>

              <p className="text-xs mt-1 opacity-80">
                {hasRentalDates
                  ? 'Availability was checked against your selected rental dates.'
                  : isAvailable
                    ? 'Select your rental dates in Inventory to check availability for your trip.'
                    : 'This vehicle has been marked unavailable in inventory.'}
              </p>

            </div>

            {/* DESCRIPTION */}

            {car.description && (
              <p className="text-gray-600 text-sm leading-relaxed mb-6">
                {car.description}
              </p>
            )}

            {/* SPECIFICATIONS */}

            <h2 className="text-lg font-bold text-gray-900 mb-3">
              Vehicle Specifications
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-6">

              {specs.map(spec => (

                <div
                  key={spec.label}
                  className="bg-white rounded-lg p-3 border border-gray-200"
                >

                  <p className="text-xs text-gray-400 mb-1">
                    {spec.label}
                  </p>

                  <p className="text-sm font-semibold text-gray-800">
                    {spec.value || '—'}
                  </p>

                </div>

              ))}

            </div>

            {/* CUSTOMER ACTIONS */}

            {!isAdmin && (
              <div className="flex flex-col sm:flex-row gap-3">

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={handleBookNow}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors"
                >
                  {isAvailable ? 'Book Now' : 'Currently Unavailable'}
                </button>

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={handleAddToCart}
                  className="flex-1 border-2 border-red-600 text-red-600 hover:bg-red-50 disabled:border-gray-300 disabled:text-gray-400 disabled:bg-gray-100 disabled:cursor-not-allowed font-bold py-3 rounded-lg transition-colors"
                >
                  Add to Cart
                </button>

              </div>
            )}

          </div>

        </div>

      </div>

    </main>
  )
}
