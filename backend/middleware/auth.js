const jwt = require('jsonwebtoken')
const User = require('../models/User')

// ============================================
// AUTHENTICATION MIDDLEWARE
// ============================================

async function protect(req, res, next) {
  const header = req.headers.authorization

  // Check authorization header
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Authentication required. No token provided.'
    })
  }

  const token = header.split(' ')[1]

  if (!token) {
    return res.status(401).json({
      message: 'Authentication token is missing.'
    })
  }

  // Verify JWT token
  let decoded

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token.'
    })
  }

  // Check token payload
  if (!decoded.id) {
    return res.status(401).json({
      message: 'Invalid authentication token.'
    })
  }

  try {
    // Find user in database
    const user = await User.findById(decoded.id)
      .select('-password')

    // Reject deleted or nonexistent users
    if (!user) {
      return res.status(401).json({
        message: 'User account no longer exists.'
      })
    }

    // Attach authenticated user to request
    req.user = user

    next()

  } catch (error) {
    console.error('Authentication error:', error.message)

    return res.status(500).json({
      message: 'Authentication failed. Please try again.'
    })
  }
}


// ============================================
// ADMIN AUTHORIZATION MIDDLEWARE
// ============================================

function adminOnly(req, res, next) {

  // Allow administrators only
  if (req.user && req.user.role === 'admin') {
    return next()
  }

  return res.status(403).json({
    message: 'Admin access required.'
  })
}


// ============================================
// EXPORT MIDDLEWARE
// ============================================

module.exports = {
  protect,
  adminOnly
}