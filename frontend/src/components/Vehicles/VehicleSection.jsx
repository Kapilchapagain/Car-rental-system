
import { useState, useEffect } from 'react'
import {
  CalendarDays,
  RotateCcw,
  Search
} from 'lucide-react'

import { useCart } from '../../context/CartContext'
import api from '../../utils/api'
import CarCard from '../CarCard/CarCard'

const PER_PAGE = 8

function getTodayDate() {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function VehicleSection({ searchFilters }) {
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [tab, setTab] = useState('All')
  const [sort, setSort] = useState('-createdAt')
  const [page, setPage] = useState(1)

  // Shared rental dates from CartContext
  const {
    rentalDates,
    setRentalDates,
    clearRentalDates
  } = useCart()

  const rentalStartDate =
    rentalDates?.rentalStartDate || ''

  const rentalEndDate =
    rentalDates?.rentalEndDate || ''

  const today = getTodayDate()

  // ============================================
  // FETCH VEHICLES
  // ============================================

  useEffect(() => {
    let active = true

    async function fetchCars() {
      setLoading(true)

      try {
        const params = {
          page,
          limit: PER_PAGE,
          sort
        }

        // Vehicle condition
        if (tab !== 'All') {
          params.condition = tab
        }

        // Brand filter
        if (
          searchFilters?.make &&
          searchFilters.make !== 'Any Make'
        ) {
          params.brand = searchFilters.make
        }

        // Model filter
        if (
          searchFilters?.model &&
          searchFilters.model !== 'Any Model'
        ) {
          params.model = searchFilters.model
        }

        // Price filter
        if (
          searchFilters?.price &&
          searchFilters.price !== 'Any Price'
        ) {
          if (searchFilters.price === 'Under Rs. 6,000') {
            params.maxPrice = 5999
          }

          if (searchFilters.price === 'Rs. 6,000–10,000') {
            params.minPrice = 6000
            params.maxPrice = 10000
          }

          if (searchFilters.price === 'Rs. 10,001–20,000') {
            params.minPrice = 10001
            params.maxPrice = 20000
          }

          if (searchFilters.price === 'Above Rs. 20,000') {
            params.minPrice = 20001
          }
        }

        // Date-based availability
        if (rentalStartDate && rentalEndDate) {
          params.rentalStartDate = rentalStartDate
          params.rentalEndDate = rentalEndDate
        }

        const { data } = await api.get('/cars', { params })

        if (!active) return

        setCars(data.cars || [])
        setTotal(data.total || 0)
        setTotalPages(data.totalPages || 1)

      } catch (error) {
        if (!active) return

        console.error('Error fetching vehicles:', error)

        setCars([])
        setTotal(0)
        setTotalPages(1)

      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchCars()

    return () => {
      active = false
    }

  }, [
    tab,
    sort,
    page,
    searchFilters,
    rentalStartDate,
    rentalEndDate
  ])

  // ============================================
  // DATE HANDLERS
  // ============================================

  function handleStartDateChange(e) {
    const value = e.target.value

    const nextEndDate =
      rentalEndDate && rentalEndDate > value
        ? rentalEndDate
        : ''

    setRentalDates({
      rentalStartDate: value,
      rentalEndDate: nextEndDate
    })

    setPage(1)
  }

  function handleEndDateChange(e) {
    setRentalDates({
      rentalEndDate: e.target.value
    })

    setPage(1)
  }

  function clearDates() {
    clearRentalDates()
    setPage(1)
  }

  // ============================================
  // FILTER HANDLERS
  // ============================================

  function changeTab(selectedTab) {
    setTab(selectedTab)
    setPage(1)
  }

  function changeSort(e) {
    setSort(e.target.value)
    setPage(1)
  }

  const datesSelected = Boolean(
    rentalStartDate && rentalEndDate
  )

  // ============================================
  // UI
  // ============================================

  return (
    <section id="inventory" className="py-14 bg-gray-50">

      <div className="max-w-7xl mx-auto px-4">

        {/* HEADER */}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 uppercase">
              Explore All Vehicles
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              {total} vehicles found
            </p>
          </div>

          {/* SORTING */}

          <select
            value={sort}
            onChange={changeSort}
            className="border border-gray-200 rounded-lg px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="-createdAt">Newest First</option>
            <option value="price">Price: Low → High</option>
            <option value="-price">Price: High → Low</option>
            <option value="name">Name: A → Z</option>
          </select>

        </div>

        {/* RENTAL DATE SELECTION */}

        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">

            <div>
              <h3 className="text-base font-semibold text-gray-900">
                Check Vehicle Availability
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Select your rental period to see available vehicles.
              </p>
            </div>

            {datesSelected && (
              <button
                type="button"
                onClick={clearDates}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
              >
                <RotateCcw size={15} />
                Clear dates
              </button>
            )}

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* PICKUP DATE */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pickup Date
              </label>

              <div className="relative">

                <CalendarDays
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />

                <input
                  type="date"
                  value={rentalStartDate}
                  min={today}
                  onChange={handleStartDateChange}
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-3 py-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                />

              </div>
            </div>

            {/* RETURN DATE */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Return Date
              </label>

              <div className="relative">

                <CalendarDays
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />

                <input
                  type="date"
                  value={rentalEndDate}
                  min={rentalStartDate || today}
                  onChange={handleEndDateChange}
                  disabled={!rentalStartDate}
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-3 py-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-50 disabled:text-gray-400"
                />

              </div>
            </div>

          </div>

          {/* AVAILABILITY MESSAGE */}

          <div className="flex items-start gap-2 mt-4 text-sm">

            {datesSelected ? (
              <>
                <Search
                  size={16}
                  className="text-green-600 mt-0.5"
                />

                <p className="text-green-700">
                  Showing vehicle availability for your selected rental dates.
                </p>
              </>
            ) : (
              <p className="text-gray-400">
                Select both dates to check which vehicles are available for your trip.
              </p>
            )}

          </div>

        </div>

        {/* VEHICLE CONDITION TABS */}

        <div className="flex gap-1 bg-white rounded-lg p-1 w-fit border border-gray-200 mb-8">

          {['All', 'New', 'Used'].map(selectedTab => (

            <button
              key={selectedTab}
              onClick={() => changeTab(selectedTab)}
              className={`px-5 py-2 rounded-md text-sm font-semibold transition-all ${
                tab === selectedTab
                  ? 'bg-red-600 text-white'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {selectedTab}
            </button>

          ))}

        </div>

        {/* VEHICLE GRID */}

        {loading ? (

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

            {[...Array(PER_PAGE)].map((_, index) => (

              <div
                key={index}
                className="bg-white rounded-xl overflow-hidden animate-pulse border border-gray-100"
              >
                <div className="h-48 bg-gray-200" />

                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-8 bg-gray-200 rounded mt-4" />
                </div>

              </div>

            ))}

          </div>

        ) : cars.length === 0 ? (

          <div className="text-center py-20 text-gray-400">

            <p className="text-lg font-semibold">
              No vehicles found
            </p>

            <p className="text-sm mt-1">
              Try adjusting your search filters.
            </p>

          </div>

        ) : (

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

            {cars.map(car => (
              <CarCard
                key={car._id}
                car={car}
                rentalStartDate={rentalStartDate}
                rentalEndDate={rentalEndDate}
              />
            ))}

          </div>

        )}

        {/* PAGINATION */}

        {!loading && totalPages > 1 && (

          <div className="flex items-center justify-center gap-2 mt-10">

            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-400 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              ‹
            </button>

            {[...Array(totalPages)].map((_, index) => (

              <button
                key={index}
                onClick={() => setPage(index + 1)}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                  page === index + 1
                    ? 'bg-red-600 text-white'
                    : 'border border-gray-200 text-gray-600 hover:border-red-400'
                }`}
              >
                {index + 1}
              </button>

            ))}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-400 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              ›
            </button>

          </div>

        )}

      </div>

    </section>
  )
}
