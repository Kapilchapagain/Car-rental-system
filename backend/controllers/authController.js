
const jwt = require('jsonwebtoken')
const User = require('../models/User')

// ============================================
// GENERATE JWT TOKEN
// ============================================

const sign = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}


// ============================================
// FORMAT USER RESPONSE
// ============================================

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
})

const formatAuthResponse = (user) => ({
  ...formatUser(user),
  token: sign(user._id)
})


// ============================================
// REGISTER NEW USER
// ============================================

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {}

    // Validate input
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Name, email and password are required'
      })
    }

    const normalizedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    // Basic email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters'
      })
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      return res.status(400).json({
        message: 'Email already registered'
      })
    }

    // Always create a normal user.
    // Never accept the role from the registration request.
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: 'user'
    })

    return res.status(201).json(
      formatAuthResponse(user)
    )

  } catch (error) {
    // Handle duplicate email race condition
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Email already registered'
      })
    }

    console.error('Registration error:', error.message)

    return res.status(500).json({
      message: 'Registration failed. Please try again.'
    })
  }
}


// ============================================
// LOGIN USER
// ============================================

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {}

    // Validate input
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    // Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Compare password
    const isMatch = await user.matchPassword(password)

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Generate JWT token
    return res.json(
      formatAuthResponse(user)
    )

  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Login failed. Please try again.'
    })
  }
}


// ============================================
// GET CURRENT LOGGED-IN USER
// ============================================

exports.getMe = (req, res) => {
  return res.json(formatUser(req.user))
}
