import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

export default function CarDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { addToCart } = useCart()
  const { user } = useAuth()

  const isAdmin = user?.role === 'admin'

  const [car, setCar] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function fetchCar() {
      try {
        setLoading(true)

        const { data } = await api.get(`/cars/${id}`)

        if (!cancelled) {
          setCar(data)
        }

      } catch (error) {
        console.error('Error fetching vehicle:', error)

        if (!cancelled) {
          navigate('/inventory')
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
  }, [id, navigate])

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-16">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!car) return null

  // Vehicle specifications
  const specs = [
    { label: 'Brand', value: car.brand },
    { label: 'Model', value: car.model },
    { label: 'Year', value: car.year },
    { label: 'Condition', value: car.condition },
    { label: 'Fuel Type', value: car.fuel },
    { label: 'Transmission', value: car.transmission },
    { label: 'Mileage', value: car.mileage },
    { label: 'Body Type', value: car.type }
  ]

  return (
    <main className="pt-16 min-h-screen bg-gray-50">

      <div className="max-w-6xl mx-auto px-4 py-10">

        {/* Back Button */}

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 mb-6 transition-colors"
        >
          ← Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

          {/* Vehicle Image */}

          <div className="rounded-2xl overflow-hidden shadow-lg bg-white">

            <img
              src={car.image || 'https://placehold.co/600x400?text=No+Image'}
              alt={`${car.name} ${car.model}`}
              className="w-full h-80 object-cover"
            />

            <div className="p-4 flex gap-2">

              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  car.condition === 'New'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {car.condition}
              </span>

              <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-600">
                {car.type}
              </span>

              <span className="text-xs font-bold px-3 py-1 rounded-full bg-green-100 text-green-600">
                {car.inStock ? 'Available' : 'Unavailable'}
              </span>

            </div>

          </div>

          {/* Vehicle Details */}

          <div>

            <h1 className="text-3xl font-black text-gray-900 mb-1">
              {car.name}
            </h1>

            <p className="text-gray-400 text-sm mb-4">
              {car.year} · {car.brand} · {car.model}
            </p>

            {/* Rental Price */}

            <div className="mb-6">

              <span className="text-4xl font-black text-gray-900">
                {formatPrice(car.price)}
              </span>

              <span className="text-gray-400 text-sm ml-2">
                / day
              </span>

            </div>

            {/* Description */}

            {car.description && (
              <p className="text-gray-600 text-sm leading-relaxed mb-6">
                {car.description}
              </p>
            )}

            {/* Specifications */}

            <h2 className="text-lg font-bold text-gray-900 mb-3">
              Vehicle Specifications
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-6">

              {specs.map(spec => (

                <div
                  key={spec.label}
                  className="bg-white rounded-xl p-3 border border-gray-100"
                >

                  <p className="text-xs text-gray-400 mb-0.5">
                    {spec.label}
                  </p>

                  <p className="text-sm font-semibold text-gray-800">
                    {spec.value || '—'}
                  </p>

                </div>

              ))}

            </div>

            {/* Customer Actions - Hidden for Admin */}

            {!isAdmin && (
              <div className="flex gap-3">

                <button
                  disabled={!car.inStock}
                  onClick={() => {
                    addToCart(car)
                    navigate('/checkout')
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-colors"
                >
                  Book Now
                </button>

                <button
                  disabled={!car.inStock}
                  onClick={() => addToCart(car)}
                  className="flex-1 border-2 border-red-600 text-red-600 hover:bg-red-50 disabled:border-gray-300 disabled:text-gray-400 font-bold py-3 rounded-xl transition-colors"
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