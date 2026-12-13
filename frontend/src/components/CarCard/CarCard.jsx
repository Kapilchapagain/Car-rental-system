
import { Link } from 'react-router-dom'
import {
  Heart,
  Gauge,
  Fuel,
  Settings2,
  CheckCircle2,
  XCircle,
  ArrowUpRight
} from 'lucide-react'

import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

export default function CarCard({
  car,
  rentalStartDate,
  rentalEndDate
}) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart()
  const { user } = useAuth()

  const isAdmin = user?.role === 'admin'
  const loved = isInWishlist(car._id)

  // Use date-based availability when rental dates are selected.
  // Otherwise use the admin's inventory availability.
  const isAvailable = car.availabilityChecked
    ? car.isAvailable === true
    : car.inStock === true

    const detailUrl =
  rentalStartDate && rentalEndDate
    ? `/car/${car._id}?rentalStartDate=${encodeURIComponent(rentalStartDate)}&rentalEndDate=${encodeURIComponent(rentalEndDate)}`
    : `/car/${car._id}`
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-lg transition-all duration-300 group">

      {/* Vehicle Image */}

      <div className="relative h-48 overflow-hidden bg-gray-100">

        <img
          src={car.image || 'https://placehold.co/400x200?text=No+Image'}
          alt={`${car.name} ${car.model || ''}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Condition Badge */}

        <span
          className={`absolute top-3 left-3 text-xs font-semibold px-3 py-1.5 rounded-full ${
            car.condition === 'New'
              ? 'bg-red-600 text-white'
              : 'bg-gray-900/80 text-white'
          }`}
        >
          {car.condition || 'Used'}
        </span>

        {/* Availability Badge */}

        <span
          className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm ${
            isAvailable
              ? 'bg-white text-green-700'
              : 'bg-white text-red-600'
          }`}
        >
          {isAvailable ? (
            <CheckCircle2 size={14} />
          ) : (
            <XCircle size={14} />
          )}

          {isAvailable ? 'Available' : 'Unavailable'}
        </span>

        {/* Wishlist Button - Customers Only */}

        {!isAdmin && (
          <button
            type="button"
            onClick={() => toggleWishlist(car)}
            aria-label={
              loved ? 'Remove from wishlist' : 'Add to wishlist'
            }
            className="absolute top-3 right-3 w-9 h-9 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50 hover:scale-105 transition-all"
          >
            <Heart
              size={18}
              className={
                loved
                  ? 'text-red-500 fill-red-500'
                  : 'text-gray-500'
              }
            />
          </button>
        )}

      </div>

      {/* Vehicle Details */}

      <div className="p-4">

        <div className="mb-1">

          <h3 className="text-base font-bold text-gray-900 truncate">
            {car.name}
          </h3>

          <p className="text-xs text-gray-500 mt-1">
            {car.year} · {car.brand} · {car.type}
          </p>

        </div>

        {/* Vehicle Specifications */}

        <div className="grid grid-cols-3 gap-2 border-y border-gray-100 py-3 my-3">

          <div className="flex flex-col items-center gap-1 text-gray-500">
            <Gauge size={17} className="text-gray-400" />

            <span className="text-xs text-center truncate w-full">
              {car.mileage || 'N/A'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 text-gray-500">
            <Fuel size={17} className="text-gray-400" />

            <span className="text-xs text-center truncate w-full">
              {car.fuel || 'N/A'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 text-gray-500">
            <Settings2 size={17} className="text-gray-400" />

            <span className="text-xs text-center truncate w-full">
              {car.transmission || 'N/A'}
            </span>
          </div>

        </div>

        {/* Price and Actions */}

        <div className="flex items-center justify-between gap-2">

          <div className="min-w-0">

            <span className="text-lg font-bold text-gray-900 block">
              {formatPrice(car.price)}
            </span>

            <span className="text-xs text-gray-400">
              per day
            </span>

          </div>

          <div className="flex gap-2 shrink-0">

            {/* Add to Cart - Customers Only */}

            {!isAdmin && (
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => addToCart(car)}
                className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                  isAvailable
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {isAvailable ? 'Add to Cart' : 'Unavailable'}
              </button>
            )}

            {/* Details - Everyone */}

            <Link
  to={detailUrl}
  className="inline-flex items-center gap-1 border border-gray-200 hover:border-red-300 text-gray-600 hover:text-red-600 text-xs font-semibold px-3 py-2 rounded-lg transition-all"
>
  Details
  <ArrowUpRight size={14} />
</Link>

          </div>

        </div>

      </div>

    </div>
  )
}
