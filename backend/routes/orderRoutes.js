
const router = require('express').Router()
const c = require('../controllers/orderController')
const { protect, adminOnly } = require('../middleware/auth')

// ============================================
// USER ROUTES
// ============================================

// Create new rental order
router.post('/', protect, c.create)

// Verify eSewa payment
router.post('/verify-esewa', protect, c.verifyEsewa)

// Verify Khalti payment
router.post('/verify-khalti', protect, c.verifyKhalti)

// Get logged-in user's orders
router.get('/myorders', protect, c.getMyOrders)


// ============================================
// ADMIN ROUTES
// ============================================

// Dashboard statistics
router.get(
  '/dashboard-stats',
  protect,
  adminOnly,
  c.getDashboardStats
)

// Get all orders
router.get('/', protect, adminOnly, c.getAll)

// Update booking status
router.put(
  '/:id/status',
  protect,
  adminOnly,
  c.updateStatus
)

// Mark COD payment as paid
router.put(
  '/:id/mark-paid',
  protect,
  adminOnly,
  c.markCodPaid
)

// Record refund after it has actually been processed
router.put(
  '/:id/mark-refunded',
  protect,
  adminOnly,
  c.markRefunded
)

// Delete order
router.delete(
  '/:id',
  protect,
  adminOnly,
  c.remove
)

module.exports = router
