const crypto = require('crypto')
const mongoose = require('mongoose')
const Order = require('../models/Order')
const Car = require('../models/Car')
const { sendBookingReceiptEmail } = require('../utils/bookingReceiptEmail')

// ============================================
// PAYMENT SETTINGS
// ============================================

const PAYMENT_WINDOW_MS = 15 * 60 * 1000

const ONLINE_PAYMENT_METHODS = ['esewa', 'khalti']

const ALLOWED_PAYMENT_METHODS = [
  'esewa',
  'khalti',
  'cod'
]

// ============================================
// COMMON HELPERS
// ============================================

function getKhaltiBaseUrl() {
  return (
    process.env.KHALTI_BASE_URL ||
    'https://dev.khalti.com/api/v2'
  ).replace(/\/$/, '')
}

function getClientUrl() {
  return (process.env.CLIENT_URL || '').replace(/\/$/, '')
}

async function readJsonResponse(response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

// Email delivery must never undo or interrupt a verified payment.
async function trySendBookingReceiptEmail(orderId) {
  try {
    await sendBookingReceiptEmail(orderId)
  } catch (error) {
    console.error(
      'Booking receipt email error:',
      error.message
    )
  }
}

async function cancelPendingOrder(orderId) {
  if (!orderId) return

  await Order.findOneAndUpdate(
    {
      _id: orderId,
      paymentStatus: { $nin: ['paid', 'refunded'] }
    },
    {
      $set: {
        status: 'cancelled',
        paymentStatus: 'failed'
      }
    }
  )
}

// ============================================
// EXPIRE UNPAID ONLINE RESERVATIONS
// ============================================

async function expirePendingOnlineReservations() {
  const now = new Date()

  const legacyCutoff = new Date(
    now.getTime() - PAYMENT_WINDOW_MS
  )

  return Order.updateMany(
    {
      status: 'pending',
      paymentStatus: 'pending',
      paymentMethod: { $in: ONLINE_PAYMENT_METHODS },

      $or: [
        {
          reservationExpiresAt: { $lte: now }
        },
        {
          reservationExpiresAt: null,
          createdAt: { $lte: legacyCutoff }
        }
      ]
    },
    {
      $set: {
        status: 'cancelled',
        paymentStatus: 'failed'
      }
    }
  )
}

// ============================================
// CALCULATE RENTAL DAYS
// ============================================

function calculateRentalDays(startDate, endDate) {
  const parseDate = value => {
    if (
      typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
      return null
    }

    const [year, month, day] = value.split('-').map(Number)

    const date = new Date(
      Date.UTC(year, month - 1, day)
    )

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

// ============================================
// RECORD VERIFIED KHALTI PAYMENT
// ============================================

async function recordVerifiedPayment(order, gatewayReference) {
  const now = new Date()

  const legacyCutoff = new Date(
    now.getTime() - PAYMENT_WINDOW_MS
  )

  // Confirm only if the reservation is still active.
  const confirmedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,

      paymentStatus: {
        $nin: ['paid', 'refunded']
      },

      status: {
        $ne: 'cancelled'
      },

      $or: [
        {
          reservationExpiresAt: {
            $gt: now
          }
        },
        {
          reservationExpiresAt: null,
          createdAt: {
            $gt: legacyCutoff
          }
        }
      ]
    },
    {
      $set: {
        paymentStatus: 'paid',
        status: 'confirmed',
        gatewayReference
      }
    },
    {
      new: true
    }
  )

  if (confirmedOrder) {
    return confirmedOrder
  }

  // The booking might already have been confirmed
  // or its reservation might have expired.
  const latestOrder = await Order.findById(order._id)

  if (!latestOrder) {
    return null
  }

  if (
    latestOrder.paymentStatus === 'paid' ||
    latestOrder.paymentStatus === 'refunded'
  ) {
    return latestOrder
  }

  // Record a genuine late payment without
  // reactivating an expired/cancelled booking.
  const latePaymentOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: {
        $nin: ['paid', 'refunded']
      }
    },
    {
      $set: {
        paymentStatus: 'paid',
        status: 'cancelled',
        cancellationReason:
          latestOrder.cancellationReason ||
          'Online payment was received after the booking reservation expired or was cancelled.',
        refundStatus: 'pending',
        gatewayReference
      }
    },
    {
      new: true
    }
  )

  return latePaymentOrder ||
    await Order.findById(order._id)
}

// ============================================
// CREATE NEW RENTAL ORDER
// ============================================

exports.create = async (req, res) => {
  let createdOrderId = null

  try {
    // Prevent admins from creating rental bookings.
    if (req.user?.role === 'admin') {
      return res.status(403).json({
        message: 'Admins are not allowed to create rental bookings.'
      })
    }

    const {
      items,
      shippingAddress,
      paymentMethod,
      rentalStartDate,
      rentalEndDate
    } = req.body || {}

    // Validate payment method.
    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Invalid payment method'
      })
    }

    // Validate cart.
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.some(item => !item || !item.car)
    ) {
      return res.status(400).json({
        message: 'Your cart is empty or invalid'
      })
    }

    // Validate rental dates.
    const rental = calculateRentalDays(
      rentalStartDate,
      rentalEndDate
    )

    if (!rental) {
      return res.status(400).json({
        message: 'Please select valid pickup and return dates.'
      })
    }

    // Check eSewa configuration.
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

    // Check Khalti configuration.
    if (paymentMethod === 'khalti') {
      if (
        !process.env.KHALTI_SECRET_KEY ||
        !process.env.CLIENT_URL
      ) {
        return res.status(500).json({
          message: 'Khalti configuration is missing'
        })
      }
    }

    // Validate car IDs.
    const carIds = items.map(item => item.car)

    if (
      carIds.some(id => !mongoose.Types.ObjectId.isValid(id))
    ) {
      return res.status(400).json({
        message: 'Invalid car ID'
      })
    }

    // Prevent duplicate cars.
    const uniqueCarIds = [...new Set(carIds.map(String))]

    if (uniqueCarIds.length !== carIds.length) {
      return res.status(400).json({
        message: 'Duplicate cars are not allowed'
      })
    }

    // Get actual car prices from MongoDB.
    const cars = await Car.find({
      _id: { $in: carIds }
    })

    if (cars.length !== carIds.length) {
      return res.status(400).json({
        message: 'One or more cars could not be found'
      })
    }

    // Expire old reservations.
    await expirePendingOnlineReservations()

    // ========================================
    // CHECK EXISTING BOOKINGS
    // ========================================

    const now = new Date()

    const legacyCutoff = new Date(
      now.getTime() - PAYMENT_WINDOW_MS
    )

    const existingBooking = await Order.findOne({
      'items.car': { $in: carIds },

      status: { $ne: 'cancelled' },

      rentalStartDate: { $lt: rental.end },
      rentalEndDate: { $gt: rental.start },

      $or: [
        // COD orders reserve the vehicle.
        {
          paymentMethod: 'cod'
        },

        // Paid orders reserve the vehicle.
        {
          paymentStatus: 'paid'
        },

        // Active online reservations.
        {
          paymentMethod: { $in: ONLINE_PAYMENT_METHODS },
          paymentStatus: 'pending',

          $or: [
            {
              reservationExpiresAt: { $gt: now }
            },
            {
              reservationExpiresAt: null,
              createdAt: { $gt: legacyCutoff }
            }
          ]
        }
      ]

    }).populate('items.car', 'name model')

    if (existingBooking) {
      const bookedCar = existingBooking.items.find(item =>
        carIds.some(
          id => String(id) === String(item.car?._id)
        )
      )

      return res.status(409).json({
        message: bookedCar
          ? `${bookedCar.car.name} is already booked for these dates. Please select another vehicle or dates.`
          : 'One or more selected vehicles are already booked for these dates.'
      })
    }

    // ========================================
    // PREPARE ORDER ITEMS
    // ========================================

    const carMap = new Map(
      cars.map(car => [car._id.toString(), car])
    )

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

    // Calculate daily rental total.
    const dailyTotal = orderItems.reduce(
      (sum, item) => sum + item.price,
      0
    )

    // Calculate complete rental cost.
    const total = Number(
      (dailyTotal * rental.days).toFixed(2)
    )

    if (!Number.isFinite(total) || total <= 0) {
      return res.status(400).json({
        message: 'Invalid rental total'
      })
    }

    // Khalti requires the amount in paisa.
    if (
      paymentMethod === 'khalti' &&
      Math.round(total * 100) < 1000
    ) {
      return res.status(400).json({
        message: 'Khalti payment amount must be at least Rs. 10.'
      })
    }

    // ========================================
    // SET RESERVATION EXPIRY
    // ========================================

    const reservationExpiresAt =
      ONLINE_PAYMENT_METHODS.includes(paymentMethod)
        ? new Date(Date.now() + PAYMENT_WINDOW_MS)
        : null

    // ========================================
    // CREATE PENDING ORDER
    // ========================================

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
        ONLINE_PAYMENT_METHODS.includes(paymentMethod)
          ? paymentMethod
          : null,

      transactionId:
        paymentMethod === 'esewa'
          ? crypto.randomUUID()
          : null,

      pidx: null,

      reservationExpiresAt
    })

    createdOrderId = order._id

    // ========================================
    // CASH ON DELIVERY
    // ========================================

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

    // ========================================
    // KHALTI PAYMENT INITIATION
    // ========================================

    if (paymentMethod === 'khalti') {
      const clientUrl = getClientUrl()
      const khaltiBaseUrl = getKhaltiBaseUrl()

      const khaltiResponse = await fetch(
        `${khaltiBaseUrl}/epayment/initiate/`,
        {
          method: 'POST',

          headers: {
            Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({
            return_url: `${clientUrl}/payment/khalti/success`,
            website_url: clientUrl,

            amount: Math.round(total * 100),

            purchase_order_id: order._id.toString(),

            purchase_order_name: `ZoomCar Rental ${order._id}`,

            customer_info: {
              name: req.user.name || 'ZoomCar Customer',
              email: req.user.email || '',
              phone: String(shippingAddress?.phone || '')
            }
          })
        }
      )

      const khaltiData = await readJsonResponse(khaltiResponse)

      if (
        !khaltiResponse.ok ||
        !khaltiData.pidx ||
        !khaltiData.payment_url
      ) {
        console.error(
          'Khalti initiation error:',
          khaltiData
        )

        await cancelPendingOrder(order._id)
        createdOrderId = null

        return res.status(502).json({
          message:
            khaltiData.detail ||
            khaltiData.error_key ||
            'Khalti payment initiation failed.'
        })
      }

      // Save the Khalti payment reference.
      order.pidx = khaltiData.pidx

      // Use Khalti's expiry when provided.
      const khaltiExpiry = khaltiData.expires_at
        ? new Date(khaltiData.expires_at)
        : new Date(
            Date.now() +
            (
              Number(khaltiData.expires_in) || 1800
            ) * 1000
          )

      order.reservationExpiresAt =
        Number.isNaN(khaltiExpiry.getTime())
          ? new Date(Date.now() + 1800 * 1000)
          : khaltiExpiry

      await order.save()

      return res.status(201).json({
        message: 'Proceed to Khalti payment.',

        order,

        payment: {
          gateway: 'khalti',
          pidx: khaltiData.pidx,
          paymentUrl: khaltiData.payment_url,
          expiresAt: order.reservationExpiresAt
        }
      })
    }

    // ========================================
    // ESEWA PAYMENT INITIATION
    // ========================================

    if (paymentMethod === 'esewa') {
      const clientUrl = getClientUrl()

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

          expiresAt: reservationExpiresAt,

          fields
        }
      })
    }

  } catch (error) {
    console.error('Order creation error:', error)

    if (createdOrderId) {
      try {
        await cancelPendingOrder(createdOrderId)
      } catch (cleanupError) {
        console.error(
          'Order cleanup error:',
          cleanupError.message
        )
      }
    }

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
    const { data } = req.body || {}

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

    if (paymentData.status !== 'COMPLETE') {
      return res.status(400).json({
        message: 'Payment was not completed'
      })
    }

    if (
      paymentData.product_code !==
      process.env.ESEWA_PRODUCT_CODE
    ) {
      return res.status(400).json({
        message: 'Invalid eSewa product code'
      })
    }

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

    const verifiedAmount = Number(
      String(result.total_amount).replace(/,/g, '')
    )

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

    if (order.paymentStatus === 'paid') {
      // Retry receipt delivery if an earlier email attempt failed.
      // The email utility skips receipts that have already been sent.
      await trySendBookingReceiptEmail(order._id)

      return res.json({
        message: 'Payment was already verified.',
        paymentStatus: 'paid',
        bookingStatus: order.status,
        bookingConfirmed: order.status !== 'cancelled',
        order
      })
    }

    const reservationExpired =
      order.reservationExpiresAt &&
      order.reservationExpiresAt <= new Date()

    const alreadyCancelled = order.status === 'cancelled'

    if (reservationExpired || alreadyCancelled) {
      order.paymentStatus = 'paid'
      order.status = 'cancelled'
      order.cancellationReason =
        order.cancellationReason ||
        'Online payment was received after the booking reservation expired or was cancelled.'
      order.refundStatus = 'pending'
      order.gatewayReference = result.ref_id

      await order.save()

      // Payment is verified, but the expired/cancelled booking is not confirmed.
      await trySendBookingReceiptEmail(order._id)

      return res.json({
        message: 'Payment was received, but the reservation has expired or been cancelled. Please contact support.',
        paymentStatus: 'paid',
        bookingStatus: 'cancelled',
        bookingConfirmed: false,
        requiresRefundReview: true,
        order
      })
    }

    order.paymentStatus = 'paid'
    order.status = 'confirmed'
    order.gatewayReference = result.ref_id

    await order.save()

    // Send the receipt only after eSewa verification and order save succeed.
    await trySendBookingReceiptEmail(order._id)

    return res.json({
      message: 'Payment verified successfully',
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      bookingConfirmed: true,
      order
    })

  } catch (error) {
    console.error('eSewa verification error:', error)

    return res.status(500).json({
      message: 'Payment verification failed'
    })
  }
}

// ============================================
// VERIFY KHALTI PAYMENT
// ============================================

exports.verifyKhalti = async (req, res) => {
  try {
    const { pidx } = req.body || {}

    if (!pidx || typeof pidx !== 'string') {
      return res.status(400).json({
        message: 'Khalti payment reference is missing'
      })
    }

    if (!process.env.KHALTI_SECRET_KEY) {
      return res.status(500).json({
        message: 'Khalti secret key is missing'
      })
    }

    const order = await Order.findOne({
      pidx,
      user: req.user._id,
      paymentMethod: 'khalti'
    })

    if (!order) {
      return res.status(404).json({
        message: 'Khalti order not found'
      })
    }

    // Ask Khalti for the actual transaction status.
    const khaltiResponse = await fetch(
      `${getKhaltiBaseUrl()}/epayment/lookup/`,
      {
        method: 'POST',
        headers: {
          Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pidx })
      }
    )

    const khaltiData = await readJsonResponse(khaltiResponse)
    const khaltiStatus = String(
      khaltiData.status || ''
    ).trim().toLowerCase()

    // Validate payment reference.
    if (
      khaltiData.pidx &&
      khaltiData.pidx !== order.pidx
    ) {
      return res.status(400).json({
        message: 'Khalti payment reference does not match'
      })
    }

    // ========================================
    // COMPLETED PAYMENT
    // ========================================

    if (khaltiStatus === 'completed') {
      const paidAmount = Number(khaltiData.total_amount)

      const expectedAmount = Math.round(
        order.total * 100
      )

      if (
        !khaltiResponse.ok ||
        !Number.isFinite(paidAmount) ||
        paidAmount !== expectedAmount
      ) {
        return res.status(400).json({
          message: 'Khalti payment amount does not match'
        })
      }

      if (!khaltiData.transaction_id) {
        return res.status(400).json({
          message: 'Khalti transaction reference is missing'
        })
      }

      const updatedOrder = await recordVerifiedPayment(
        order,
        khaltiData.transaction_id
      )

      if (!updatedOrder) {
        return res.status(404).json({
          message: 'Order no longer exists'
        })
      }

      // Send/retry the receipt only after Khalti confirms the payment.
      // For a late payment, the receipt explains that refund review is needed.
      await trySendBookingReceiptEmail(updatedOrder._id)

      const bookingConfirmed = [
        'confirmed',
        'completed'
      ].includes(updatedOrder.status)

      return res.json({
        message: bookingConfirmed
          ? 'Khalti payment verified successfully.'
          : 'Payment was received, but the booking has expired or been cancelled. Please contact support.',

        paymentStatus: updatedOrder.paymentStatus,
        bookingStatus: updatedOrder.status,
        bookingConfirmed,

        requiresRefundReview:
          updatedOrder.paymentStatus === 'paid' &&
          !bookingConfirmed,

        order: updatedOrder
      })
    }

    // ========================================
    // CANCELLED OR EXPIRED PAYMENT
    // ========================================

    if (
      [
        'user canceled',
        'canceled',
        'cancelled',
        'expired',
        'failed'
      ].includes(khaltiStatus)
    ) {
      // Never downgrade a payment that was already received.
      if (
        order.paymentStatus === 'paid' ||
        order.paymentStatus === 'refunded'
      ) {
        return res.json({
          message: 'This order already has a recorded payment.',
          paymentStatus: order.paymentStatus,
          bookingStatus: order.status,
          bookingConfirmed: [
            'confirmed',
            'completed'
          ].includes(order.status),
          order
        })
      }

      const failedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          paymentStatus: {
            $nin: ['paid', 'refunded']
          }
        },
        {
          $set: {
            paymentStatus: 'failed',
            status: 'cancelled'
          }
        },
        {
          new: true
        }
      )

      const latestOrder =
        failedOrder || await Order.findById(order._id)

      return res.json({
        message: 'Khalti payment was cancelled, expired, or unsuccessful.',

        paymentStatus: latestOrder.paymentStatus,
        bookingStatus: latestOrder.status,
        bookingConfirmed: false,

        order: latestOrder
      })
    }

    // ========================================
    // REFUNDED PAYMENT
    // ========================================

    if (khaltiStatus === 'refunded') {
      const refundedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id
        },
        {
          $set: {
            paymentStatus: 'refunded',
            status: 'cancelled',
            refundStatus: 'refunded',
            refundReference:
              khaltiData.refund_id ||
              khaltiData.transaction_id ||
              order.gatewayReference ||
              null,
            refundProcessedAt: new Date()
          }
        },
        {
          new: true
        }
      )

      return res.json({
        message: 'Khalti payment has been refunded.',

        paymentStatus: 'refunded',
        bookingStatus: 'cancelled',
        bookingConfirmed: false,

        order: refundedOrder
      })
    }

    // ========================================
    // PENDING OR INITIATED PAYMENT
    // ========================================

    if (
      khaltiStatus === 'pending' ||
      khaltiStatus === 'initiated'
    ) {
      return res.status(202).json({
        message: 'Payment is still pending. Please check again later.',

        paymentStatus: order.paymentStatus,
        bookingStatus: order.status,
        bookingConfirmed: false,

        order
      })
    }

    // Unknown response or API error.
    console.error('Khalti lookup response:', khaltiData)

    return res.status(502).json({
      message:
        khaltiData.detail ||
        'Unable to determine Khalti payment status.'
    })

  } catch (error) {
    console.error('Khalti verification error:', error)

    return res.status(500).json({
      message: 'Khalti payment verification failed'
    })
  }
}

// ============================================
// GET LOGGED-IN USER'S ORDERS
// ============================================

exports.getMyOrders = async (req, res) => {
  try {
    await expirePendingOnlineReservations()

    const orders = await Order.find({
      user: req.user._id
    })
      .populate('items.car', 'name model year image price')
      .sort('-createdAt')

    res.json(orders)

  } catch (error) {
    console.error(
      'Get user orders error:',
      error.message
    )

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
    await expirePendingOnlineReservations()

    const page = Math.max(
      1,
      Number(req.query.page) || 1
    )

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
    console.error(
      'Get all orders error:',
      error.message
    )

    res.status(500).json({
      message: error.message
    })
  }
}

// ============================================
// ADMIN: DASHBOARD STATISTICS
// ============================================

exports.getDashboardStats = async (req, res) => {
  try {
    await expirePendingOnlineReservations()

    const [result] = await Order.aggregate([
      {
        $facet: {

          bookingCounts: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 }
              }
            }
          ],

          paymentCounts: [
            {
              $group: {
                _id: '$paymentStatus',
                count: { $sum: 1 }
              }
            }
          ],

          paidRevenue: [
            {
              $match: {
                paymentStatus: 'paid'
              }
            },
            {
              $group: {
                _id: null,
                amount: { $sum: '$total' },
                count: { $sum: 1 }
              }
            }
          ],

          pendingPayments: [
            {
              $match: {
                paymentStatus: 'pending'
              }
            },
            {
              $group: {
                _id: null,
                amount: { $sum: '$total' },
                count: { $sum: 1 }
              }
            }
          ],

          revenueByMethod: [
            {
              $match: {
                paymentStatus: 'paid'
              }
            },
            {
              $group: {
                _id: '$paymentMethod',
                amount: { $sum: '$total' },
                count: { $sum: 1 }
              }
            }
          ]

        }
      }
    ])

    const stats = result || {
      bookingCounts: [],
      paymentCounts: [],
      paidRevenue: [],
      pendingPayments: [],
      revenueByMethod: []
    }

    const bookingCounts = Object.fromEntries(
      stats.bookingCounts.map(item => [
        item._id,
        item.count
      ])
    )

    const paymentCounts = Object.fromEntries(
      stats.paymentCounts.map(item => [
        item._id,
        item.count
      ])
    )

    const revenueByMethod = Object.fromEntries(
      stats.revenueByMethod.map(item => [
        item._id,
        {
          amount: item.amount,
          count: item.count
        }
      ])
    )

    const paidRevenue = stats.paidRevenue[0] || {
      amount: 0,
      count: 0
    }

    const pendingPayments = stats.pendingPayments[0] || {
      amount: 0,
      count: 0
    }

    res.json({

      totalBookings: Object.values(bookingCounts)
        .reduce((sum, count) => sum + count, 0),

      bookingsByStatus: {
        pending: bookingCounts.pending || 0,
        confirmed: bookingCounts.confirmed || 0,
        completed: bookingCounts.completed || 0,
        cancelled: bookingCounts.cancelled || 0
      },

      paymentsByStatus: {
        pending: paymentCounts.pending || 0,
        paid: paymentCounts.paid || 0,
        failed: paymentCounts.failed || 0,
        refunded: paymentCounts.refunded || 0
      },

      totalPaidRevenue: paidRevenue.amount,
      paidOrdersCount: paidRevenue.count,

      pendingPaymentAmount: pendingPayments.amount,
      pendingPaymentsCount: pendingPayments.count,

      revenueByMethod: {
        esewa: {
          amount: revenueByMethod.esewa?.amount || 0,
          count: revenueByMethod.esewa?.count || 0
        },

        khalti: {
          amount: revenueByMethod.khalti?.amount || 0,
          count: revenueByMethod.khalti?.count || 0
        },

        cod: {
          amount: revenueByMethod.cod?.amount || 0,
          count: revenueByMethod.cod?.count || 0
        }
      }

    })

  } catch (error) {
    console.error(
      'Dashboard statistics error:',
      error
    )

    res.status(500).json({
      message: 'Unable to calculate dashboard statistics'
    })
  }
}

// ============================================
// ADMIN: UPDATE ORDER STATUS
// ============================================

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body || {}

    const cancellationReason =
      typeof req.body?.cancellationReason === 'string'
        ? req.body.cancellationReason.trim()
        : ''

    const allowedStatuses = [
      'pending',
      'confirmed',
      'completed',
      'cancelled'
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid booking status.'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid order ID.'
      })
    }

    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.'
      })
    }

    // Do not reopen cancelled bookings.
    if (order.status === 'cancelled') {
      return res.status(400).json({
        message: 'Cancelled bookings cannot be reopened.'
      })
    }

    // Completed bookings are final.
    if (order.status === 'completed') {
      return res.status(400).json({
        message: 'This rental has already been completed.'
      })
    }

    // Do not move confirmed bookings backwards.
    if (
      status === 'pending' &&
      order.status !== 'pending'
    ) {
      return res.status(400).json({
        message: 'A booking cannot be moved back to pending.'
      })
    }

    // ========================================
    // CONFIRM BOOKING
    // ========================================

    if (status === 'confirmed') {

      if (
        ['failed', 'refunded'].includes(order.paymentStatus)
      ) {
        return res.status(400).json({
          message: 'Failed or refunded bookings cannot be confirmed.'
        })
      }

      // Online payment must be successfully verified.
      if (
        ONLINE_PAYMENT_METHODS.includes(order.paymentMethod) &&
        order.paymentStatus !== 'paid'
      ) {
        return res.status(400).json({
          message: 'Please wait for successful online payment verification.'
        })
      }

      // COD bookings can be confirmed before payment.
      order.status = 'confirmed'
    }

    // ========================================
    // COMPLETE RENTAL
    // ========================================

    else if (status === 'completed') {

      if (order.status !== 'confirmed') {
        return res.status(400).json({
          message: 'Only confirmed bookings can be completed.'
        })
      }

      if (order.paymentStatus !== 'paid') {
        return res.status(400).json({
          message: 'Payment must be completed before completing the rental.'
        })
      }

      order.status = 'completed'
    }

    // ========================================
    // CANCEL BOOKING
    // ========================================

    else if (status === 'cancelled') {

      if (order.paymentStatus === 'paid') {

        if (!cancellationReason) {
          return res.status(400).json({
            message: 'Please provide a cancellation reason.'
          })
        }

        if (cancellationReason.length > 500) {
          return res.status(400).json({
            message: 'Cancellation reason cannot exceed 500 characters.'
          })
        }

        // Payment remains paid until an actual refund occurs.
        order.refundStatus = 'pending'

        order.cancellationReason = cancellationReason

      } else {
        // No refund is required for unpaid bookings.
        order.refundStatus = 'not_required'

        order.cancellationReason = cancellationReason
      }

      order.status = 'cancelled'
    }

    await order.save()

    return res.json(order)

  } catch (error) {
    console.error('Update order status error:', error)

    return res.status(500).json({
      message: 'Unable to update booking status.'
    })
  }
}

// ============================================
// ADMIN: MARK A PAID, CANCELLED ORDER AS REFUNDED
// ============================================

exports.markRefunded = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid order ID'
      })
    }

    const refundReference =
      typeof req.body?.refundReference === 'string'
        ? req.body.refundReference.trim()
        : ''

    if (!refundReference) {
      return res.status(400).json({
        message: 'Please provide the refund transaction reference.'
      })
    }

    if (refundReference.length > 150) {
      return res.status(400).json({
        message: 'Refund reference cannot exceed 150 characters.'
      })
    }

    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    if (order.status !== 'cancelled') {
      return res.status(400).json({
        message: 'Only cancelled bookings can be marked as refunded.'
      })
    }

    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({
        message: 'Only paid bookings can be marked as refunded.'
      })
    }

    if (order.refundStatus === 'refunded') {
      return res.status(400).json({
        message: 'This booking has already been marked as refunded.'
      })
    }

    if (order.refundStatus !== 'pending') {
      return res.status(400).json({
        message: 'This booking does not have a pending refund.'
      })
    }

    // This endpoint records a refund that has already been processed
    // outside ZoomCar. It does not send money to the payment gateway.
    order.paymentStatus = 'refunded'
    order.refundStatus = 'refunded'
    order.refundReference = refundReference
    order.refundProcessedAt = new Date()

    await order.save()

    return res.json({
      message: 'Refund recorded successfully.',
      paymentStatus: order.paymentStatus,
      refundStatus: order.refundStatus,
      refundReference: order.refundReference,
      refundProcessedAt: order.refundProcessedAt,
      order
    })

  } catch (error) {
    console.error('Mark refund error:', error)

    return res.status(500).json({
      message: 'Unable to record refund.'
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
    console.error(
      'Delete order error:',
      error.message
    )

    res.status(500).json({
      message: error.message
    })
  }
}

// ============================================
// ADMIN: MARK COD PAYMENT AS PAID
// ============================================

exports.markCodPaid = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found'
      })
    }

    // Only COD payments can be manually marked as paid.
    if (order.paymentMethod !== 'cod') {
      return res.status(400).json({
        message: 'Only COD payments can be manually updated.'
      })
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({
        message: 'Cannot mark a cancelled booking as paid.'
      })
    }

    // If already paid, retry the receipt if an earlier
    // email attempt failed. The email service prevents duplicates.
    if (order.paymentStatus === 'paid') {
      await trySendBookingReceiptEmail(order._id)

      return res.json({
        message: 'Payment is already marked as paid.',
        paymentStatus: order.paymentStatus
      })
    }

    if (!['confirmed', 'completed'].includes(order.status)) {
      return res.status(400).json({
        message: 'Confirm the booking before marking it as paid.'
      })
    }

    if (order.paymentStatus !== 'pending') {
      return res.status(400).json({
        message: 'This payment cannot be marked as paid.'
      })
    }

    // Update payment status.
    order.paymentStatus = 'paid'

    await order.save()

    // Send receipt after payment is successfully saved.
    await trySendBookingReceiptEmail(order._id)

    res.json({
      message: 'COD payment marked as paid successfully.',
      paymentStatus: order.paymentStatus,
      order
    })

  } catch (error) {
    console.error('Mark COD payment error:', error)

    res.status(500).json({
      message: 'Unable to update payment status.'
    })
  }
}