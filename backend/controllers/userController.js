
const mongoose = require('mongoose')
const User = require('../models/User')

// ============================================
// ADMIN: GET ALL USERS
// ============================================

exports.getAll = async (req, res) => {
  try {
    const { search } = req.query
    const query = {}

    if (search && typeof search === 'string') {
      // Escape special regex characters
      const safeSearch = search
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

      if (safeSearch) {
        query.$or = [
          {
            name: {
              $regex: safeSearch,
              $options: 'i'
            }
          },
          {
            email: {
              $regex: safeSearch,
              $options: 'i'
            }
          }
        ]
      }
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort('-createdAt'),

      User.countDocuments(query)
    ])

    res.json({
      users,
      total
    })

  } catch (error) {
    console.error('Get users error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve users'
    })
  }
}


// ============================================
// ADMIN: CHANGE USER ROLE
// ============================================

exports.updateRole = async (req, res) => {
  try {
    const { id } = req.params
    const { role } = req.body

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid user ID'
      })
    }

    // Validate requested role against User schema
    const rolePath = User.schema.path('role')

    const allowedRoles = rolePath?.enumValues?.length
      ? rolePath.enumValues
      : ['user', 'admin']

    if (
      typeof role !== 'string' ||
      !allowedRoles.includes(role)
    ) {
      return res.status(400).json({
        message: 'Invalid user role'
      })
    }

    // Find target user
    const user = await User.findById(id).select('-password')

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    // Prevent changing your own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(403).json({
        message: 'You cannot change your own role'
      })
    }

    // Prevent creating additional administrators
    if (role === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Creating additional administrators is not allowed'
      })
    }

    // Prevent demoting the last administrator
    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = await User.countDocuments({
        role: 'admin'
      })

      if (adminCount <= 1) {
        return res.status(403).json({
          message: 'The last administrator cannot be demoted'
        })
      }
    }

    // Update role
    user.role = role

    await user.save()

    res.json({
      message: 'User role updated successfully',
      user
    })

  } catch (error) {
    console.error('Update user role error:', error.message)

    res.status(400).json({
      message: error.message
    })
  }
}


// ============================================
// ADMIN: DELETE USER
// ============================================

exports.remove = async (req, res) => {
  try {
    const { id } = req.params

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid user ID'
      })
    }

    // Find user
    const user = await User.findById(id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    // Prevent admin from deleting their own account
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(403).json({
        message: 'You cannot delete your own account'
      })
    }

    // Prevent deleting the last administrator
    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({
        role: 'admin'
      })

      if (adminCount <= 1) {
        return res.status(403).json({
          message: 'The last administrator cannot be deleted'
        })
      }
    }

    await User.findByIdAndDelete(id)

    res.json({
      message: 'User deleted successfully'
    })

  } catch (error) {
    console.error('Delete user error:', error.message)

    res.status(500).json({
      message: 'Unable to delete user'
    })
  }
}
