
const Car = require('../models/Car')
const Order = require('../models/Order')

// ============================================
// DATE VALIDATION
// ============================================

function parseRentalDate(value) {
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

// ============================================
// GET ALL CARS
// ============================================

exports.getAll = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 8,
      condition,
      brand,
      model,
      type,
      minPrice,
      maxPrice,
      sort = '-createdAt',
      rentalStartDate,
      rentalEndDate
    } = req.query

    const currentPage = Math.max(1, Number(page) || 1)
    const pageSize = Math.min(
      100,
      Math.max(1, Number(limit) || 8)
    )

    const q = {}

    // Vehicle filters
    if (condition) q.condition = condition

    if (brand) {
      q.brand = {
        $regex: brand,
        $options: 'i'
      }
    }

    if (model) {
      q.model = {
        $regex: model,
        $options: 'i'
      }
    }

    if (type) q.type = type

    // Price filters
    if (minPrice || maxPrice) {
      q.price = {}

      if (minPrice) q.price.$gte = Number(minPrice)

      if (maxPrice) q.price.$lte = Number(maxPrice)
    }

    // Validate selected rental dates
    const hasStartDate = Boolean(rentalStartDate)
    const hasEndDate = Boolean(rentalEndDate)

    if (hasStartDate !== hasEndDate) {
      return res.status(400).json({
        message: 'Please provide both pickup and return dates.'
      })
    }

    let rental = null

    if (hasStartDate && hasEndDate) {
      const start = parseRentalDate(rentalStartDate)
      const end = parseRentalDate(rentalEndDate)

      if (!start || !end || end <= start) {
        return res.status(400).json({
          message: 'Please select valid rental dates.'
        })
      }

      rental = { start, end }
    }

    // Fetch vehicles
    const [cars, total] = await Promise.all([
      Car.find(q)
        .sort(sort)
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),

      Car.countDocuments(q)
    ])

    // ========================================
    // CHECK DATE-BASED AVAILABILITY
    // ========================================

    const unavailableCarIds = new Set()

    if (rental && cars.length > 0) {
      const carIds = cars.map(car => car._id)

      const now = new Date()

      const legacyCutoff = new Date(
        now.getTime() - 15 * 60 * 1000
      )

      // Find bookings overlapping selected dates.
      // Cancelled and failed bookings do not block cars.
      const existingBookings = await Order.find({
        'items.car': { $in: carIds },

        status: { $ne: 'cancelled' },

        rentalStartDate: { $lt: rental.end },
        rentalEndDate: { $gt: rental.start },

        $or: [
          // COD bookings
          {
            paymentMethod: 'cod'
          },

          // Successfully paid bookings
          {
            paymentStatus: 'paid'
          },

          // Active online payment reservations
          {
            paymentMethod: {
              $in: ['esewa', 'khalti']
            },

            paymentStatus: 'pending',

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
          }
        ]
      }).select('items')

      // Collect IDs of booked vehicles
      existingBookings.forEach(order => {
        order.items.forEach(item => {
          if (item.car) {
            unavailableCarIds.add(
              String(item.car)
            )
          }
        })
      })
    }

    // ========================================
    // RETURN VEHICLES WITH AVAILABILITY
    // ========================================

    const carsWithAvailability = cars.map(car => {
      const inInventory = car.inStock === true

      const isBooked = rental
        ? unavailableCarIds.has(String(car._id))
        : false

      const isAvailable = inInventory && !isBooked

      return {
        ...car.toObject(),

        // Date-based availability when dates are supplied.
        // Otherwise uses the admin inventory setting.
        isAvailable,

        availabilityStatus: isAvailable
          ? 'available'
          : 'unavailable',

        availabilityChecked: Boolean(rental)
      }
    })

    return res.json({
      cars: carsWithAvailability,

      total,

      page: currentPage,

      totalPages: Math.ceil(total / pageSize),

      availabilityChecked: Boolean(rental),

      rentalDates: rental
        ? {
            startDate: rentalStartDate,
            endDate: rentalEndDate
          }
        : null
    })

  } catch (error) {
    console.error('Get cars error:', error)

    return res.status(500).json({
      message: 'Unable to fetch vehicles.'
    })
  }
}

// ============================================
// GET SINGLE CAR
// ============================================


exports.getOne = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id)

    if (!car) {
      return res.status(404).json({
        message: 'Car not found'
      })
    }

    const { rentalStartDate, rentalEndDate } = req.query

    const hasStartDate = Boolean(rentalStartDate)
    const hasEndDate = Boolean(rentalEndDate)

    if (hasStartDate !== hasEndDate) {
      return res.status(400).json({
        message: 'Please provide both rental dates.'
      })
    }

    let isAvailable = car.inStock === true
    let availabilityChecked = false

    if (hasStartDate && hasEndDate) {
      const start = parseRentalDate(rentalStartDate)
      const end = parseRentalDate(rentalEndDate)

      if (!start || !end || end <= start) {
        return res.status(400).json({
          message: 'Invalid rental dates.'
        })
      }

      const now = new Date()
      const legacyCutoff = new Date(
        now.getTime() - 15 * 60 * 1000
      )

      const existingBooking = await Order.findOne({
        'items.car': car._id,

        status: { $ne: 'cancelled' },

        rentalStartDate: { $lt: end },
        rentalEndDate: { $gt: start },

        $or: [
          { paymentMethod: 'cod' },

          { paymentStatus: 'paid' },

          {
            paymentMethod: {
              $in: ['esewa', 'khalti']
            },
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
      })

      isAvailable =
        car.inStock === true && !existingBooking

      availabilityChecked = true
    }

    res.json({
      ...car.toObject(),
      isAvailable,
      availabilityChecked
    })

  } catch (error) {
    console.error('Get single car error:', error)

    res.status(500).json({
      message: error.message
    })
  }
}



// ============================================
// CREATE CAR
// ============================================

exports.create = async (req, res) => {
  try {
    const car = await Car.create(req.body)

    res.status(201).json(car)

  } catch (error) {
    res.status(400).json({
      message: error.message
    })
  }
}

// ============================================
// UPDATE CAR
// ============================================

exports.update = async (req, res) => {
  try {
    const car = await Car.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    )

    if (!car) {
      return res.status(404).json({
        message: 'Car not found'
      })
    }

    res.json(car)

  } catch (error) {
    res.status(400).json({
      message: error.message
    })
  }
}

// ============================================
// DELETE CAR
// ============================================

exports.remove = async (req, res) => {
  try {
    const car = await Car.findByIdAndDelete(
      req.params.id
    )

    if (!car) {
      return res.status(404).json({
        message: 'Car not found'
      })
    }

    res.json({
      message: 'Deleted'
    })

  } catch (error) {
    res.status(500).json({
      message: error.message
    })
  }
}
