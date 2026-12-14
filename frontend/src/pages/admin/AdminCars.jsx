
import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Power,
  CarFront,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react'

import api from '../../utils/api'

// ============================================
// DEFAULT FORM
// ============================================

const EMPTY = {
  name: '',
  model: '',
  brand: '',
  year: '',
  price: '',
  mileage: '',
  fuel: 'Petrol',
  transmission: 'Automatic',
  condition: 'New',
  type: 'SUV',
  image: '',
  description: '',
  inStock: true
}

const PER_PAGE = 10

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString('en-IN')}`

// ============================================
// FORM OPTIONS
// ============================================

const FIELDS = [
  ['name', 'Car Name', 'text'],
  ['model', 'Model', 'text'],
  ['brand', 'Brand', 'text'],
  ['year', 'Manufacturing Year', 'number'],
  ['price', 'Daily Rental Price (Rs.)', 'number'],
  ['mileage', 'Mileage', 'text'],
  ['image', 'Image URL', 'url']
]

const SELECTS = [
  ['fuel', 'Fuel Type', ['Petrol', 'Diesel', 'Electric', 'Hybrid']],
  ['transmission', 'Transmission', ['Automatic', 'Manual']],
  ['condition', 'Condition', ['New', 'Used']],
  ['type', 'Body Type', ['SUV', 'Sedan', 'Coupe', 'Pickup', 'MPV', 'Hatchback']]
]

// ============================================
// STATUS BADGE
// ============================================

function StockBadge({ inStock }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
        inStock
          ? 'bg-green-50 text-green-700'
          : 'bg-red-50 text-red-600'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          inStock ? 'bg-green-500' : 'bg-red-500'
        }`}
      />

      {inStock ? 'Available' : 'Unavailable'}
    </span>
  )
}

// ============================================
// ADMIN CARS PAGE
// ============================================

export default function AdminCars() {
  const [cars, setCars] = useState([])
  const [total, setTotal] = useState(0)

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [updatingStockId, setUpdatingStockId] = useState(null)

  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const [form, setForm] = useState({ ...EMPTY })

  const [error, setError] = useState('')
  const [pageError, setPageError] = useState('')
  const [success, setSuccess] = useState('')

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE))

  // ============================================
  // FETCH CARS
  // ============================================

  const fetchCars = useCallback(async () => {
    setLoading(true)
    setPageError('')

    try {
      const params = {
        page,
        limit: PER_PAGE
      }

      if (search.trim()) {
        params.brand = search.trim()
      }

      const { data } = await api.get('/cars', { params })

      setCars(data.cars || [])
      setTotal(data.total || 0)

    } catch (err) {
      console.error('Fetch cars error:', err)

      setPageError(
        err.response?.data?.message ||
        'Unable to load vehicles.'
      )

    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    fetchCars()
  }, [fetchCars])

  // ============================================
  // OPEN CREATE MODAL
  // ============================================

  function openCreate() {
    setEditing(null)
    setForm({ ...EMPTY })
    setError('')
    setModal(true)
  }

  // ============================================
  // OPEN EDIT MODAL
  // ============================================

  function openEdit(car) {
    setEditing(car)

    setForm({
      name: car.name || '',
      model: car.model || '',
      brand: car.brand || '',
      year: car.year ?? '',
      price: car.price ?? '',
      mileage: car.mileage || '',
      fuel: car.fuel || 'Petrol',
      transmission: car.transmission || 'Automatic',
      condition: car.condition || 'New',
      type: car.type || 'SUV',
      image: car.image || '',
      description: car.description || '',
      inStock: car.inStock !== false
    })

    setError('')
    setModal(true)
  }

  // ============================================
  // CLOSE MODAL
  // ============================================

  function closeModal() {
    if (saving) return

    setModal(false)
    setEditing(null)
    setError('')
  }

  // ============================================
  // UPDATE FORM
  // ============================================

  function update(e) {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // ============================================
  // SAVE CAR
  // ============================================

  async function handleSave(e) {
    e.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        model: form.model.trim(),
        brand: form.brand.trim(),
        year: Number(form.year),
        price: Number(form.price),
        inStock: Boolean(form.inStock)
      }

      if (
        !Number.isInteger(payload.year) ||
        payload.year < 1900 ||
        payload.year > new Date().getFullYear() + 1
      ) {
        throw new Error('Please enter a valid manufacturing year.')
      }

      if (!Number.isFinite(payload.price) || payload.price <= 0) {
        throw new Error('Please enter a valid daily rental price.')
      }

      if (editing) {
        await api.put(`/cars/${editing._id}`, payload)
      } else {
        await api.post('/cars', payload)
      }

      setModal(false)
      setEditing(null)

      setSuccess(
        editing
          ? 'Vehicle updated successfully.'
          : 'Vehicle added successfully.'
      )

      await fetchCars()

    } catch (err) {
      console.error('Save car error:', err)

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to save vehicle.'
      )

    } finally {
      setSaving(false)
    }
  }

  // ============================================
  // TOGGLE VEHICLE AVAILABILITY
  // ============================================

  async function toggleAvailability(car) {
    if (updatingStockId) return

    setUpdatingStockId(car._id)
    setPageError('')
    setSuccess('')

    try {
      await api.put(`/cars/${car._id}`, {
        inStock: !car.inStock
      })

      setSuccess(
        `${car.name} is now ${
          !car.inStock ? 'available' : 'unavailable'
        }.`
      )

      await fetchCars()

    } catch (err) {
      console.error('Availability update error:', err)

      setPageError(
        err.response?.data?.message ||
        'Unable to update vehicle availability.'
      )

    } finally {
      setUpdatingStockId(null)
    }
  }

  // ============================================
  // DELETE VEHICLE
  // ============================================

  async function handleDelete() {
    if (!deleteId || deleting) return

    setDeleting(true)
    setPageError('')
    setSuccess('')

    try {
      await api.delete(`/cars/${deleteId}`)

      setDeleteId(null)

      const remainingTotal = Math.max(0, total - 1)
      const remainingPages = Math.max(
        1,
        Math.ceil(remainingTotal / PER_PAGE)
      )

      if (page > remainingPages) {
        setPage(remainingPages)
      } else {
        await fetchCars()
      }

      setSuccess('Vehicle deleted successfully.')

    } catch (err) {
      console.error('Delete car error:', err)

      setPageError(
        err.response?.data?.message ||
        'Unable to delete vehicle.'
      )

    } finally {
      setDeleting(false)
    }
  }

  // ============================================
  // SEARCH
  // ============================================

  function handleSearch(e) {
    setSearch(e.target.value)
    setPage(1)
  }

  // ============================================
  // UI
  // ============================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div>
          <div className="flex items-center gap-3">

            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <CarFront size={22} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Cars Management
              </h1>

              <p className="text-sm text-gray-500 mt-1">
                Manage your rental vehicle inventory.
              </p>
            </div>

          </div>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-3 rounded-lg transition-colors"
        >
          <Plus size={18} />
          Add New Car
        </button>

      </div>

      {/* SUMMARY */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <p className="text-sm text-gray-500 font-medium">
            Total Vehicles
          </p>

          <p className="text-2xl font-bold text-gray-900 mt-2">
            {total}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <p className="text-sm text-gray-500 font-medium">
            Available Vehicles
          </p>

          <p className="text-2xl font-bold text-green-600 mt-2">
            {cars.filter(car => car.inStock).length}
          </p>

          <p className="text-xs text-gray-400 mt-1">
            On this page
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <p className="text-sm text-gray-500 font-medium">
            Unavailable Vehicles
          </p>

          <p className="text-2xl font-bold text-red-600 mt-2">
            {cars.filter(car => !car.inStock).length}
          </p>

          <p className="text-xs text-gray-400 mt-1">
            On this page
          </p>
        </div>

      </div>

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-lg p-3 text-sm">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {pageError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          <AlertCircle size={17} />
          {pageError}
        </div>
      )}

      {/* SEARCH */}

      <div className="bg-white border border-gray-200 rounded-xl p-4">

        <div className="flex flex-col sm:flex-row gap-3">

          <div className="relative flex-1">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={handleSearch}
              placeholder="Search by vehicle brand..."
              className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />

          </div>

          <button
            onClick={() => {
              setPage(1)
              setSearch('')
            }}
            className="px-4 py-3 text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
          >
            Clear Search
          </button>

          <button
            onClick={fetchCars}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 border border-gray-200 rounded-lg px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>

        </div>

      </div>

      {/* VEHICLE TABLE */}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">

        {loading ? (

          <div className="flex items-center justify-center py-20">
            <div className="w-9 h-9 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : cars.length === 0 ? (

          <div className="text-center py-16">

            <CarFront
              size={40}
              className="text-gray-300 mx-auto mb-3"
            />

            <h3 className="text-base font-semibold text-gray-800">
              No vehicles found
            </h3>

            <p className="text-sm text-gray-400 mt-1 mb-5">
              Add a vehicle or try a different search.
            </p>

            <button
              onClick={openCreate}
              className="bg-red-600 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-red-700"
            >
              Add First Vehicle
            </button>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead className="bg-gray-50 border-b border-gray-100">

                <tr>
                  {[
                    'Vehicle',
                    'Brand',
                    'Year',
                    'Daily Price',
                    'Condition',
                    'Availability',
                    'Actions'
                  ].map(heading => (

                    <th
                      key={heading}
                      className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {heading}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody className="divide-y divide-gray-100">

                {cars.map(car => (

                  <tr
                    key={car._id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >

                    {/* VEHICLE */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <img
                          src={
                            car.image ||
                            'https://placehold.co/80x60?text=Car'
                          }
                          alt={car.name}
                          onError={e => {
                            e.currentTarget.src =
                              'https://placehold.co/80x60?text=Car'
                          }}
                          className="w-14 h-11 rounded-lg object-cover bg-gray-100"
                        />

                        <div>
                          <p className="font-semibold text-gray-900 whitespace-nowrap">
                            {car.name} {car.model}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            {car.type}
                          </p>
                        </div>

                      </div>

                    </td>

                    {/* BRAND */}

                    <td className="px-5 py-4 text-gray-600">
                      {car.brand}
                    </td>

                    {/* YEAR */}

                    <td className="px-5 py-4 text-gray-600">
                      {car.year}
                    </td>

                    {/* PRICE */}

                    <td className="px-5 py-4 font-semibold text-gray-900 whitespace-nowrap">
                      {formatPrice(car.price)}
                      <span className="block text-xs font-normal text-gray-400">
                        per day
                      </span>
                    </td>

                    {/* CONDITION */}

                    <td className="px-5 py-4">
                      <span
                        className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${
                          car.condition === 'New'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {car.condition}
                      </span>
                    </td>

                    {/* AVAILABILITY */}

                    <td className="px-5 py-4">

                      <div className="flex flex-col items-start gap-2">

                        <StockBadge inStock={car.inStock} />

                        <button
                          type="button"
                          onClick={() => toggleAvailability(car)}
                          disabled={updatingStockId === car._id}
                          className={`text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                            car.inStock
                              ? 'text-red-600 hover:text-red-700'
                              : 'text-green-600 hover:text-green-700'
                          }`}
                        >
                          <Power size={13} />

                          {updatingStockId === car._id
                            ? 'Updating...'
                            : car.inStock
                              ? 'Mark Unavailable'
                              : 'Mark Available'}
                        </button>

                      </div>

                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-2">

                        <button
                          onClick={() => openEdit(car)}
                          title="Edit vehicle"
                          aria-label="Edit vehicle"
                          className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => setDeleteId(car._id)}
                          title="Delete vehicle"
                          aria-label="Delete vehicle"
                          className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* PAGINATION */}

        {!loading && totalPages > 1 && (

          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">

            <p className="text-xs text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">

              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:border-red-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:border-red-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight size={16} />
              </button>

            </div>

          </div>

        )}

      </div>

      {/* ========================================
          CREATE / EDIT MODAL
      ======================================== */}

      {modal && (

        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={closeModal}
        >

          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">

              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editing ? 'Edit Vehicle' : 'Add New Vehicle'}
                </h2>

                <p className="text-xs text-gray-400 mt-1">
                  Enter the vehicle information below.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>

            </div>

            {/* FORM */}

            <form onSubmit={handleSave} className="p-6">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {FIELDS.map(([name, label, type]) => (

                  <div
                    key={name}
                    className={name === 'image' ? 'sm:col-span-2' : ''}
                  >

                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      {label}
                    </label>

                    <input
                      name={name}
                      type={type}
                      value={form[name]}
                      onChange={update}
                      required={!['image'].includes(name)}
                      min={
                        name === 'price'
                          ? '1'
                          : name === 'year'
                            ? '1900'
                            : undefined
                      }
                      max={
                        name === 'year'
                          ? new Date().getFullYear() + 1
                          : undefined
                      }
                      step={name === 'price' ? 'any' : '1'}
                      placeholder={label}
                      disabled={saving}
                      className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-50"
                    />

                  </div>

                ))}

                {/* SELECT FIELDS */}

                {SELECTS.map(([name, label, options]) => (

                  <div key={name}>

                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      {label}
                    </label>

                    <select
                      name={name}
                      value={form[name]}
                      onChange={update}
                      disabled={saving}
                      className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-50"
                    >
                      {options.map(option => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>

                  </div>

                ))}

                {/* DESCRIPTION */}

                <div className="sm:col-span-2">

                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={update}
                    rows={4}
                    disabled={saving}
                    placeholder="Enter vehicle description..."
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none disabled:bg-gray-50"
                  />

                </div>

                {/* IMAGE PREVIEW */}

                {form.image && (
                  <div className="sm:col-span-2">

                    <p className="text-xs font-semibold text-gray-600 mb-2">
                      Image Preview
                    </p>

                    <img
                      src={form.image}
                      alt="Vehicle preview"
                      onError={e => {
                        e.currentTarget.style.display = 'none'
                      }}
                      className="w-full h-40 object-cover rounded-lg border border-gray-200"
                    />

                  </div>
                )}

                {/* INVENTORY AVAILABILITY */}

                <div className="sm:col-span-2 bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">

                  <div>

                    <p className="text-sm font-semibold text-gray-800">
                      Vehicle Availability
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      Control whether customers can book this vehicle.
                    </p>

                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">

                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={e => setForm(prev => ({
                        ...prev,
                        inStock: e.target.checked
                      }))}
                      disabled={saving}
                      className="w-4 h-4 accent-red-600"
                    />

                    <span className="text-sm font-semibold text-gray-700">
                      {form.inStock ? 'Available' : 'Unavailable'}
                    </span>

                  </label>

                </div>

              </div>

              {/* FORM ERROR */}

              {error && (
                <div className="flex items-start gap-2 mt-5 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
                  <AlertCircle size={17} className="shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              {/* FORM ACTIONS */}

              <div className="flex gap-3 mt-6">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  {saving
                    ? 'Saving...'
                    : editing
                      ? 'Save Changes'
                      : 'Add Vehicle'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* ========================================
          DELETE CONFIRMATION
      ======================================== */}

      {deleteId && (

        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl p-7 max-w-sm w-full shadow-2xl">

            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-5">
              <Trash2 size={22} />
            </div>

            <h3 className="text-lg font-bold text-gray-900">
              Delete this vehicle?
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              This action cannot be undone. Are you sure you want to delete this vehicle?
            </p>

            {pageError && (
              <p className="text-sm text-red-600 mt-3">
                {pageError}
              </p>
            )}

            <div className="flex gap-3 mt-6">

              <button
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}
