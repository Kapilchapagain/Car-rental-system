
import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  X,
  FileText
} from 'lucide-react'
import api from '../../utils/api'

const EMPTY = {
  title: '',
  excerpt: '',
  content: '',
  image: '',
  category: '',
  author: ''
}

const formatDate = (date) => {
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

export default function AdminBlogs() {
  const [posts, setPosts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ ...EMPTY })

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [error, setError] = useState('')
  const [pageError, setPageError] = useState('')
  const [success, setSuccess] = useState('')

  const [deleteId, setDeleteId] = useState(null)

  // ============================================
  // FETCH BLOG POSTS
  // ============================================

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setPageError('')

    try {
      // Fetch up to 100 posts instead of the default 10.
      const { data } = await api.get('/blogs', {
        params: {
          page: 1,
          limit: 100
        }
      })

      const postList = Array.isArray(data.posts)
        ? data.posts
        : Array.isArray(data)
          ? data
          : []

      setPosts(postList)
      setTotal(data.total ?? postList.length)

    } catch (err) {
      console.error('Fetch blogs error:', err)

      setPosts([])
      setTotal(0)

      setPageError(
        err.response?.data?.message ||
        'Unable to load blog posts.'
      )

    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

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

  function openEdit(post) {
    setEditing(post)

    // Only include fields defined in the Blog model.
    setForm({
      title: post.title || '',
      excerpt: post.excerpt || '',
      content: post.content || '',
      image: post.image || '',
      category: post.category || '',
      author: post.author || ''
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
    setForm({ ...EMPTY })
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
  // CREATE / UPDATE BLOG POST
  // ============================================

  async function handleSave(e) {
    e.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const postData = {
        title: form.title.trim(),
        author: form.author.trim(),
        category: form.category.trim(),
        image: form.image.trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim()
      }

      if (editing) {
        await api.put(
          `/blogs/${editing._id}`,
          postData
        )
      } else {
        await api.post('/blogs', postData)
      }

      const message = editing
        ? 'Blog post updated successfully.'
        : 'Blog post published successfully.'

      setModal(false)
      setEditing(null)
      setForm({ ...EMPTY })

      await fetchPosts()

      setSuccess(message)

    } catch (err) {
      console.error('Save blog error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save blog post.'
      )

    } finally {
      setSaving(false)
    }
  }

  // ============================================
  // DELETE BLOG POST
  // ============================================

  async function handleDelete(id) {
    setDeleting(true)
    setPageError('')
    setSuccess('')

    try {
      await api.delete(`/blogs/${id}`)

      setDeleteId(null)

      await fetchPosts()

      setSuccess('Blog post deleted successfully.')

    } catch (err) {
      console.error('Delete blog error:', err)

      setPageError(
        err.response?.data?.message ||
        'Unable to delete blog post.'
      )

    } finally {
      setDeleting(false)
    }
  }

  // ============================================
  // PAGE UI
  // ============================================

  return (
    <div>

      {/* PAGE HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

        <div>
          <h1 className="text-2xl font-black text-gray-900">
            Blog Management
          </h1>

          <p className="text-sm text-gray-400 mt-1">
            {total} blog posts
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          <Plus size={19} />
          New Post
        </button>

      </div>

      {/* NOTIFICATIONS */}

      {pageError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5 text-sm">
          {pageError}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 mb-5 text-sm">
          {success}
        </div>
      )}

      {/* BLOG POSTS CONTAINER */}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {loading ? (

          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          </div>

        ) : posts.length === 0 ? (

          <div className="text-center py-16 text-gray-400">

            <FileText
              size={36}
              className="mx-auto mb-3 text-gray-300"
            />

            <p className="text-lg font-semibold mb-2">
              No blog posts yet
            </p>

            <p className="text-sm mb-5">
              Create your first blog post to get started.
            </p>

            <button
              type="button"
              onClick={openCreate}
              className="bg-red-600 text-white font-bold px-5 py-2.5 rounded-xl hover:bg-red-700 transition-colors"
            >
              Create First Post
            </button>

          </div>

        ) : (

          <div className="divide-y divide-gray-50">

            {posts.map(post => (

              <div
                key={post._id}
                className="flex items-center gap-4 p-5 hover:bg-gray-50 transition-colors"
              >

                {/* COVER IMAGE */}

                <img
                  src={
                    post.image ||
                    'https://placehold.co/64x48?text=Blog'
                  }
                  alt={post.title || 'Blog cover'}
                  onError={e => {
                    e.currentTarget.src =
                      'https://placehold.co/64x48?text=Blog'
                  }}
                  className="w-16 h-12 object-cover rounded-xl flex-shrink-0"
                />

                {/* POST INFORMATION */}

                <div className="flex-1 min-w-0">

                  <div className="flex items-center gap-2 mb-1 flex-wrap">

                    {post.category && (
                      <span className="text-xs bg-red-100 text-red-600 font-bold px-2 py-0.5 rounded-full">
                        {post.category}
                      </span>
                    )}

                    <span className="text-xs text-gray-400">
                      {formatDate(post.createdAt)}
                    </span>

                  </div>

                  <h3 className="font-bold text-gray-900 truncate">
                    {post.title}
                  </h3>

                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {post.excerpt ||
                      post.content?.substring(0, 80)}
                  </p>

                </div>

                {/* ACTIONS */}

                <div className="flex gap-2 flex-shrink-0">

                  <button
                    type="button"
                    onClick={() => openEdit(post)}
                    className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                    title="Edit post"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPageError('')
                      setDeleteId(post._id)
                    }}
                    className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    title="Delete post"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* CREATE / EDIT MODAL */}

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

            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">

              <h2 className="text-lg font-black text-gray-900">
                {editing ? 'Edit Post' : 'New Blog Post'}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="text-gray-400 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={21} />
              </button>

            </div>

            {/* BLOG FORM */}

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4"
            >

              {[
                ['title', 'Title'],
                ['author', 'Author'],
                ['category', 'Category (e.g. News, Tips)'],
                ['image', 'Cover Image URL'],
                ['excerpt', 'Short Excerpt']
              ].map(([name, label]) => (

                <div key={name}>

                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    {label}
                    {name === 'title' ? ' *' : ''}
                  </label>

                  <input
                    name={name}
                    value={form[name]}
                    onChange={update}
                    required={name === 'title'}
                    disabled={saving}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-50"
                    placeholder={label}
                  />

                </div>

              ))}

              {/* CONTENT */}

              <div>

                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Content *
                </label>

                <textarea
                  name="content"
                  value={form.content}
                  onChange={update}
                  required
                  disabled={saving}
                  minLength={1}
                  rows={8}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-y disabled:bg-gray-50"
                  placeholder="Write your blog post content here..."
                />

              </div>

              {/* FORM ERROR */}

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 px-4 py-3 rounded-xl">
                  {error}
                </p>
              )}

              {/* FORM BUTTONS */}

              <div className="flex gap-3 pt-2">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-3 rounded-xl hover:border-gray-300 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl"
                >
                  {saving
                    ? 'Saving...'
                    : editing
                      ? 'Save Changes'
                      : 'Publish Post'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DELETE CONFIRMATION MODAL */}

      {deleteId && (

        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl">

            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <Trash2 size={23} />
            </div>

            <h3 className="text-lg font-black text-gray-900 mb-2">
              Delete this post?
            </h3>

            <p className="text-sm text-gray-500 mb-6">
              This action cannot be undone.
            </p>

            <div className="flex gap-3">

              <button
                type="button"
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-3 rounded-xl disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleDelete(deleteId)}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 disabled:opacity-50"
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
