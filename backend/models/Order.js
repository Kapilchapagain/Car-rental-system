
const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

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

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled'],
    default: 'pending'
  },

  shippingAddress: {
    address: String,
    city: String,
    state: String,
    zip: String,
    phone: String
  },

  paymentMethod: {
    type: String,
    enum: ['esewa', 'khalti', 'cod'],
    required: true
  },

  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },

  transactionId: {
    type: String,
    default: null
  },

  gatewayReference: {
    type: String,
    default: null
  },

  paymentGateway: {
    type: String,
    enum: ['esewa', 'khalti', null],
    default: null
  }

}, { timestamps: true })

module.exports = mongoose.model('Order', orderSchema)
