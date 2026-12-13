
const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema({

  // Customer
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Rental vehicles
  items: [{
    car: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      required: true
    },

    price: {
      type: Number,
      required: true
    }
  }],

  // Rental dates
  rentalStartDate: {
    type: Date,
    required: true
  },

  rentalEndDate: {
    type: Date,
    required: true
  },

  rentalDays: {
    type: Number,
    required: true,
    min: 1
  },

  // Final rental amount
  total: {
    type: Number,
    required: true
  },

  // Booking status
  status: {
    type: String,
    enum: [
      'pending',
      'confirmed',
      'completed',
      'cancelled'
    ],
    default: 'pending'
  },

  // Customer address
  shippingAddress: {
    address: String,
    city: String,
    state: String,
    zip: String,
    phone: String
  },

  // Payment method
  paymentMethod: {
    type: String,
    enum: ['esewa', 'khalti', 'cod'],
    required: true
  },

  // Payment status
  paymentStatus: {
    type: String,
    enum: [
      'pending',
      'paid',
      'failed',
      'refunded'
    ],
    default: 'pending'
  },

  // Transaction ID
  transactionId: {
    type: String,
    default: null
  },

  // Khalti payment identifier
  pidx: {
    type: String,
    default: null
  },

  // Payment gateway reference
  gatewayReference: {
    type: String,
    default: null
  },

  // Payment gateway
  paymentGateway: {
    type: String,
    enum: ['esewa', 'khalti', null],
    default: null
  },

  // Online payment reservation expiry
  reservationExpiresAt: {
    type: Date,
    default: null
  }

}, { timestamps: true })


module.exports = mongoose.model('Order', orderSchema)
