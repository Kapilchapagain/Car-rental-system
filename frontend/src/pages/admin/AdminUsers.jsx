
import { useState, useEffect } from 'react'
import { Search, Trash2, ShieldCheck, X } from 'lucide-react'
import api from '../../utils/api'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deleteId, setDeleteId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ============================================
  // FETCH USERS
  // ============================================

  useEffect(() => {
    fetchUsers()
  }, [search])

  async function fetchUsers() {
    setLoading(true)
    setError('')

    try {
      const params = {}

      if (search.trim()) {
        params.search = search.trim()
      }

      const { data } = await api.get('/users', { params })

      const userList = Array.isArray(data.users)
        ? data.users
        : Array.isArray(data)
          ? data
          : []

      setUsers(userList)
      setTotal(data.total ?? userList.length)

    } catch (err) {
      console.error('Fetch users error:', err)

      setUsers([])
      setTotal(0)

      setError(
        err.response?.data?.message ||
        'Unable to load users.'
      )

    } finally {
      setLoading(false)
    }
  }

  // ============================================
  // DELETE CUSTOMER
  // ============================================

  async function handleDelete(id) {
    setDeleting(true)
    setError('')
    setSuccess('')

    try {
      await api.delete(`/users/${id}`)

      setDeleteId(null)
      setSuccess('Customer account deleted successfully.')

      await fetchUsers()

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete customer account.'
      )

    } finally {
      setDeleting(false)
    }
  }

  // ============================================
  // FORMAT DATE
  // ============================================

  function formatDate(date) {
    if (!date) return 'Not available'

    const parsed = new Date(date)

    if (Number.isNaN(parsed.getTime())) {
      return 'Not available'
    }

    return parsed.toLocaleDateString('en-NP', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kathmandu'
    })
  }

  const selectedUser = users.find(
    user => user._id === deleteId
  )

  // ============================================
  // PAGE UI
  // ============================================

  return (
    <div>

      {/* PAGE HEADER */}

      <div className="flex items-center justify-between mb-6">

        <div>
          <h1 className="text-2xl font-black text-gray-900">
            Users Management
          </h1>

          <p className="text-sm text-gray-400 mt-1">
            {total} registered users
          </p>
        </div>

      </div>

      {/* SEARCH */}

      <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-5">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />

        </div>

      </div>

      {/* NOTIFICATIONS */}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 mb-5 text-sm">
          {success}
        </div>
      )}

      {/* USERS TABLE */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {loading ? (

          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : users.length === 0 ? (

          <div className="text-center py-16 text-gray-400">
            <p className="text-lg font-semibold">
              No users found
            </p>

            <p className="text-sm mt-1">
              Registered users will appear here.
            </p>
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead className="bg-gray-50">

                <tr>
                  {[
                    'User',
                    'Email',
                    'Role',
                    'Joined',
                    'Actions'
                  ].map(heading => (

                    <th
                      key={heading}
                      className="text-left px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                    >
                      {heading}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody className="divide-y divide-gray-50">

                {users.map(user => (

                  <tr
                    key={user._id}
                    className="hover:bg-gray-50 transition-colors"
                  >

                    {/* USER */}

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-3">

                        <div className="w-9 h-9 bg-red-100 rounded-full flex items-center justify-center text-red-700 text-sm font-bold flex-shrink-0">
                          {user.name?.charAt(0).toUpperCase() || 'U'}
                        </div>

                        <span className="font-semibold text-gray-900 whitespace-nowrap">
                          {user.name}
                        </span>

                      </div>

                    </td>

                    {/* EMAIL */}

                    <td className="px-6 py-4 text-gray-600">
                      {user.email}
                    </td>

                    {/* ROLE */}

                    <td className="px-6 py-4">

                      {user.role === 'admin' ? (

                        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-red-50 text-red-600">
                          <ShieldCheck size={14} />
                          Administrator
                        </span>

                      ) : (

                        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-gray-100 text-gray-600">
                          Customer
                        </span>

                      )}

                    </td>

                    {/* JOINED */}

                    <td className="px-6 py-4 text-gray-400 text-xs whitespace-nowrap">
                      {formatDate(user.createdAt)}
                    </td>

                    {/* ACTIONS */}

                    <td className="px-6 py-4">

                      {user.role === 'admin' ? (

                        <span className="text-xs font-semibold text-gray-400">
                          Protected Account
                        </span>

                      ) : (

                        <button
                          type="button"
                          onClick={() => {
                            setError('')
                            setSuccess('')
                            setDeleteId(user._id)
                          }}
                          className="inline-flex items-center gap-1.5 p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete customer"
                        >
                          <Trash2 size={17} />
                        </button>

                      )}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

      {/* DELETE CONFIRMATION MODAL */}

      {deleteId && (

        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl p-7 max-w-sm w-full shadow-2xl">

            <div className="flex items-center justify-between mb-5">

              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                <Trash2 size={22} />
              </div>

              <button
                type="button"
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={20} />
              </button>

            </div>

            <h3 className="text-lg font-black text-gray-900 mb-2">
              Delete Customer Account?
            </h3>

            <p className="text-sm text-gray-500 mb-2">
              Are you sure you want to delete this customer?
            </p>

            {selectedUser && (
              <div className="bg-gray-50 rounded-xl p-3 mb-5">
                <p className="text-sm font-semibold text-gray-800">
                  {selectedUser.name}
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  {selectedUser.email}
                </p>
              </div>
            )}

            <p className="text-xs text-gray-400 mb-6">
              This action cannot be undone. Existing booking records will remain, but the customer will no longer be able to log in.
            </p>

            <div className="flex gap-3">

              <button
                type="button"
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleDelete(deleteId)}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white font-semibold py-3 rounded-xl hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete User'}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}
