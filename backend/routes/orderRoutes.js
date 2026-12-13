
const router = require('express').Router()
const c = require('../controllers/orderController')
const { protect, adminOnly } = require('../middleware/auth')

// User routes

// Create new order
router.post('/', protect, c.create)

// Verify eSewa payment
router.post('/verify-esewa', protect, c.verifyEsewa)

// Get logged-in user's orders
router.get('/myorders', protect, c.getMyOrders)


// Admin routes

// Get all orders
router.get('/', protect, adminOnly, c.getAll)

// Update order status
router.put('/:id/status', protect, adminOnly, c.updateStatus)

// Delete order
router.delete('/:id', protect, adminOnly, c.remove)

module.exports = router
