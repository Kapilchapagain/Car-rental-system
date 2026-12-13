
const crypto = require('crypto')
const mongoose = require('mongoose')
const Order = require('../models/Order')
const Car = require('../models/Car')

// Calculate rental days from YYYY-MM-DD dates
function calculateRentalDays(startDate, endDate) {
  const parseDate = value => {
    if (
      typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      return null
    }

    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null
    }

    return date
  }

  const start = parseDate(startDate)
  const end = parseDate(endDate)

  if (!start || !end || end <= start) {
    return null
  }

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  if (start < today) {
    return null
  }

  return {
    start,
    end,
    days: (end.getTime() - start.getTime()) / 86400000
  }
}

// CREATE NEW ORDER



exports.create = async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      rentalStartDate,
      rentalEndDate
    } = req.body

    // Validate payment method
    if (!['esewa', 'cod'].includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Invalid payment method'
      })
    }

    // Validate cart
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.some(item => !item || !item.car)
    ) {
      return res.status(400).json({
        message: 'Your cart is empty or invalid'
      })
    }

    // Validate rental dates
    const rental = calculateRentalDays(
      rentalStartDate,
      rentalEndDate
    )

    if (!rental) {
      return res.status(400).json({
        message: 'Please select valid pickup and return dates.'
      })
    }

    // Check eSewa configuration
    if (paymentMethod === 'esewa') {
      if (
        !process.env.ESEWA_SECRET_KEY ||
        !process.env.ESEWA_PRODUCT_CODE ||
        !process.env.CLIENT_URL
      ) {
        return res.status(500).json({
          message: 'eSewa configuration is missing'
        })
      }
    }

    // Validate car IDs
    const carIds = items.map(item => item.car)

    if (
      carIds.some(id => !mongoose.Types.ObjectId.isValid(id))
    ) {
      return res.status(400).json({
        message: 'Invalid car ID'
      })
    }

    // Prevent duplicate cars
    const uniqueCarIds = [...new Set(carIds.map(String))]

    if (uniqueCarIds.length !== carIds.length) {
      return res.status(400).json({
        message: 'Duplicate cars are not allowed'
      })
    }

    // Get actual car prices from MongoDB
    const cars = await Car.find({
      _id: { $in: carIds }
    })

    if (cars.length !== carIds.length) {
      return res.status(400).json({
        message: 'One or more cars could not be found'
      })
    }
    // Check whether selected cars are already booked
const existingBooking = await Order.findOne({
  'items.car': { $in: carIds },

  // Cancelled orders do not block availability
  status: { $ne: 'cancelled' },

  // Check overlapping rental dates
  rentalStartDate: { $lt: rental.end },
  rentalEndDate: { $gt: rental.start }
}).populate('items.car', 'name model')

if (existingBooking) {
  const bookedCar = existingBooking.items.find(item =>
    carIds.some(
      id => id.toString() === item.car?._id?.toString()
    )
  )

  return res.status(409).json({
    message: bookedCar
      ? `${bookedCar.car.name} is already booked for these dates. Please select another vehicle or dates.`
      : 'One or more selected vehicles are already booked for these dates.'
  })
}

    const carMap = new Map(
      cars.map(car => [car._id.toString(), car])
    )

    // Prepare order items using database prices
    const orderItems = items.map(item => {
      const car = carMap.get(String(item.car))

      if (car.inStock === false) {
        throw new Error(`${car.name} is not available`)
      }

      if (!Number.isFinite(car.price) || car.price <= 0) {
        throw new Error(`Invalid price for ${car.name}`)
      }

      return {
        car: car._id,
        price: car.price
      }
    })

    // Calculate daily total
    const dailyTotal = orderItems.reduce(
      (sum, item) => sum + item.price,
      0
    )

    // Calculate complete rental cost
    const total = Number(
      (dailyTotal * rental.days).toFixed(2)
    )

    if (!Number.isFinite(total) || total <= 0) {
      return res.status(400).json({
        message: 'Invalid rental total'
      })
    }

    // Create pending order
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,

      rentalStartDate: rental.start,
      rentalEndDate: rental.end,
      rentalDays: rental.days,

      total,
      shippingAddress,
      paymentMethod,

      paymentStatus: 'pending',

      paymentGateway:
        paymentMethod === 'esewa' ? 'esewa' : null,

      transactionId:
        paymentMethod === 'esewa'
          ? crypto.randomUUID()
          : null
    })

    // CASH ON DELIVERY
    if (paymentMethod === 'cod') {
      return res.status(201).json({
        message: 'Rental order placed successfully',
        order,
        payment: {
          gateway: 'cod',
          status: 'pending'
        }
      })
    }

    // ESEWA PAYMENT
    const clientUrl = process.env.CLIENT_URL.replace(/\/$/, '')
    const productCode = process.env.ESEWA_PRODUCT_CODE
    const secretKey = process.env.ESEWA_SECRET_KEY

    const amount = total.toFixed(2)

    const signedFieldNames =
      'total_amount,transaction_uuid,product_code'

    const fields = {
      amount,
      tax_amount: '0',
      total_amount: amount,
      transaction_uuid: order.transactionId,
      product_code: productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: `${clientUrl}/payment/esewa/success`,
      failure_url: `${clientUrl}/payment/failed?orderId=${order._id}`,
      signed_field_names: signedFieldNames
    }

    // Generate eSewa signature
    const message =
      `total_amount=${fields.total_amount},` +
      `transaction_uuid=${fields.transaction_uuid},` +
      `product_code=${fields.product_code}`

    fields.signature = crypto
      .createHmac('sha256', secretKey)
      .update(message)
      .digest('base64')

    return res.status(201).json({
      message: 'Rental order created. Proceed to eSewa.',
      order,
      payment: {
        gateway: 'esewa',
        paymentUrl:
          process.env.ESEWA_PAYMENT_URL ||
          'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
        fields
      }
    })

  } catch (error) {
    console.error('Order creation error:', error.message)

    return res.status(500).json({
      message: error.message || 'Could not create order'
    })
  }
}



// ============================================
// VERIFY ESEWA PAYMENT
// ============================================

exports.verifyEsewa = async (req, res) => {
  try {
    const { data } = req.body

    if (!data || typeof data !== 'string') {
      return res.status(400).json({
        message: 'Payment response is missing'
      })
    }

    if (!process.env.ESEWA_SECRET_KEY) {
      return res.status(500).json({
        message: 'eSewa secret key is missing'
      })
    }

    // Decode Base64 response from eSewa
    let paymentData

    try {
      paymentData = JSON.parse(
        Buffer.from(data, 'base64').toString('utf8')
      )
    } catch {
      return res.status(400).json({
        message: 'Invalid eSewa response'
      })
    }

    // Validate signed fields
    const requiredFields = [
      'transaction_code',
      'status',
      'total_amount',
      'transaction_uuid',
      'product_code',
      'signed_field_names'
    ]

    if (
      typeof paymentData.signed_field_names !== 'string' ||
      !paymentData.signature
    ) {
      return res.status(400).json({
        message: 'Payment signature is missing'
      })
    }

    const signedFields =
      paymentData.signed_field_names.split(',')

    // Check required fields and prevent duplicate fields
    if (
      new Set(signedFields).size !== signedFields.length ||
      !requiredFields.every(field =>
        signedFields.includes(field)
      ) ||
      signedFields.includes('signature')
    ) {
      return res.status(400).json({
        message: 'Invalid signed fields'
      })
    }

    // Generate expected response signature
    const message = signedFields.map(field => {
      if (
        !Object.prototype.hasOwnProperty.call(
          paymentData,
          field
        )
      ) {
        throw new Error('Missing signed payment field')
      }

      return `${field}=${paymentData[field]}`
    }).join(',')

    const expectedSignature = crypto
      .createHmac('sha256', process.env.ESEWA_SECRET_KEY)
      .update(message)
      .digest('base64')

    // Compare signatures safely
    const expectedBuffer = Buffer.from(
      expectedSignature,
      'utf8'
    )

    const receivedBuffer = Buffer.from(
      paymentData.signature,
      'utf8'
    )

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(
        expectedBuffer,
        receivedBuffer
      )
    ) {
      return res.status(400).json({
        message: 'Invalid payment signature'
      })
    }

    // Check payment status
    if (paymentData.status !== 'COMPLETE') {
      return res.status(400).json({
        message: 'Payment was not completed'
      })
    }

    // Check product code
    if (
      paymentData.product_code !==
      process.env.ESEWA_PRODUCT_CODE
    ) {
      return res.status(400).json({
        message: 'Invalid eSewa product code'
      })
    }

    // Find order belonging to the logged-in user
    const order = await Order.findOne({
      transactionId: paymentData.transaction_uuid,
      user: req.user._id,
      paymentMethod: 'esewa'
    })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    // Check callback amount
    const paidAmount = Number(
      String(paymentData.total_amount).replace(/,/g, '')
    )

    if (
      !Number.isFinite(paidAmount) ||
      Math.round(paidAmount * 100) !==
      Math.round(order.total * 100)
    ) {
      return res.status(400).json({
        message: 'Payment amount does not match'
      })
    }

    // ========================================
    // VERIFY TRANSACTION DIRECTLY WITH ESEWA
    // ========================================

    const statusUrl =
      process.env.ESEWA_STATUS_URL ||
      'https://rc.esewa.com.np/api/epay/transaction/status/'

    const statusParams = new URLSearchParams({
      product_code: process.env.ESEWA_PRODUCT_CODE,
      total_amount: order.total.toFixed(2),
      transaction_uuid: order.transactionId
    })

    const verificationResponse = await fetch(
      `${statusUrl}?${statusParams.toString()}`
    )

    if (!verificationResponse.ok) {
      return res.status(502).json({
        message: 'Could not contact eSewa for verification'
      })
    }

    const result = await verificationResponse.json()

    // Check verified amount
    const verifiedAmount = Number(
      String(result.total_amount).replace(/,/g, '')
    )

    // Validate eSewa's verification response
    if (
      result.status !== 'COMPLETE' ||
      result.transaction_uuid !== order.transactionId ||
      result.product_code !== process.env.ESEWA_PRODUCT_CODE ||
      !Number.isFinite(verifiedAmount) ||
      Math.round(verifiedAmount * 100) !==
      Math.round(order.total * 100) ||
      !result.ref_id
    ) {
      return res.status(400).json({
        message: 'eSewa could not verify this payment',
        paymentStatus: result.status
      })
    }

    // ========================================
    // UPDATE ORDER AFTER SUCCESSFUL VERIFICATION
    // ========================================

    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid'
      order.status = 'confirmed'
      order.gatewayReference = result.ref_id

      await order.save()
    }

    return res.json({
      message: 'Payment verified successfully',

      paymentStatus: order.paymentStatus,

      order
    })

  } catch (error) {
    console.error('eSewa verification error:', error.message)

    return res.status(500).json({
      message: 'Payment verification failed'
    })
  }
}


// ============================================
// GET LOGGED-IN USER'S ORDERS
// ============================================

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id
    })
      .populate('items.car', 'name model year image price')
      .sort('-createdAt')

    res.json(orders)

  } catch (error) {
    res.status(500).json({
      message: error.message
    })
  }
}


// ============================================
// ADMIN: GET ALL ORDERS
// ============================================

exports.getAll = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    )

    const query = {}

    if (req.query.status) {
      query.status = req.query.status
    }

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('user', 'name email')
        .populate('items.car', 'name model year image')
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit),

      Order.countDocuments(query)
    ])

    res.json({
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    })

  } catch (error) {
    res.status(500).json({
      message: error.message
    })
  }
}


// ============================================
// ADMIN: UPDATE ORDER STATUS
// ============================================

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body

    const allowedStatuses = [
      'pending',
      'confirmed',
      'completed',
      'cancelled'
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid order status'
      })
    }

    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    // Do not manually confirm unpaid eSewa orders
    if (
      ['confirmed', 'completed'].includes(status) &&
      order.paymentMethod === 'esewa' &&
      order.paymentStatus !== 'paid'
    ) {
      return res.status(400).json({
        message: 'eSewa payment must be verified first'
      })
    }

    order.status = status

    await order.save()

    res.json(order)

  } catch (error) {
    res.status(400).json({
      message: error.message
    })
  }
}


// ============================================
// ADMIN: DELETE ORDER
// ============================================

exports.remove = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(
      req.params.id
    )

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    res.json({
      message: 'Order deleted successfully'
    })

  } catch (error) {
    res.status(500).json({
      message: error.message
    })
  }
}
