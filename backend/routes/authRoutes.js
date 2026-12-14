
const router = require('express').Router()

const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword
} = require('../controllers/authController')

const { protect } = require('../middleware/auth')

// Public authentication routes
router.post('/register', register)
router.post('/login', login)

// Public password recovery routes
router.post('/forgot-password', forgotPassword)
router.post('/reset-password/:token', resetPassword)

// Protected profile routes
router.get('/me', protect, getMe)
router.put('/profile', protect, updateProfile)
router.put('/change-password', protect, changePassword)

module.exports = router
