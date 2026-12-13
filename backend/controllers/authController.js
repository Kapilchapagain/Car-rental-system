// backend/controllers/authController.js
const jwt  = require('jsonwebtoken')
const User = require('../models/User')

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })
const fmt  = (u, token) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, token })

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already registered' })
    const user = await User.create({ name, email, password })
    res.status(201).json(fmt(user, sign(user._id)))
  } catch (e) { res.status(500).json({ message: e.message }) }
}

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    // Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (!user) {
      console.log('Login failed: User not found')

      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Compare password
    const isMatch = await user.matchPassword(password)

    console.log('User found:', user.email)
    console.log('Password matched:', isMatch)
    console.log('User role:', user.role)

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Generate token
    const token = sign(user._id)

    res.json(fmt(user, token))

  } catch (error) {
    console.error('Login error:', error.message)

    res.status(500).json({
      message: error.message
    })
  }
}

exports.getMe = (req, res) => res.json(req.user)
