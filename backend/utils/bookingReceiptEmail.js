const nodemailer = require('nodemailer')
const Order = require('../models/Order')

let transporter = null

// ============================================
// EMAIL TRANSPORTER
// ============================================

function getTransporter() {
  if (transporter) {
    return transporter
  }

  const port = Number(process.env.SMTP_PORT || 465)

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure:
      String(process.env.SMTP_SECURE || port === 465)
        .toLowerCase() === 'true',

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  })

  return transporter
}

// ============================================
// EMAIL HELPERS
// ============================================

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }

    return entities[character]
  })
}

function formatPrice(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

function formatDate(date) {
  if (!date) return 'Not available'

  return new Date(date).toLocaleDateString('en-NP', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kathmandu'
  })
}

function getPaymentMethod(method) {
  const methods = {
    esewa: 'eSewa',
    khalti: 'Khalti',
    cod: 'Cash on Delivery'
  }

  return methods[method] || method || 'Not specified'
}

// Avoid repeating the vehicle model when it is
// already included in the vehicle name.
function getVehicleName(name, model) {
  const vehicleName = String(name || '').trim()
  const vehicleModel = String(model || '').trim()

  if (!vehicleName) {
    return vehicleModel || 'Vehicle information unavailable'
  }

  if (!vehicleModel) {
    return vehicleName
  }

  const normalizedName = vehicleName.toLowerCase()
  const normalizedModel = vehicleModel.toLowerCase()

  if (normalizedName.includes(normalizedModel)) {
    return vehicleName
  }

  if (normalizedModel.includes(normalizedName)) {
    return vehicleModel
  }

  return `${vehicleName} ${vehicleModel}`
}

// Correctly display singular and plural rental days.
function formatRentalDuration(days) {
  const rentalDays = Number(days) || 0

  return `${rentalDays} ${rentalDays === 1 ? 'day' : 'days'}`
}

// ============================================
// SEND BOOKING CONFIRMATION AND PAYMENT RECEIPT
// ============================================

async function sendBookingReceiptEmail(orderId) {
  let claimTime = null

  try {
    // Find the order first.
    const existingOrder = await Order.findById(orderId)

    if (!existingOrder) {
      return false
    }

    // Only send receipts for paid bookings.
    // COD receipts are sent only after an admin records payment.
    if (
      !['esewa', 'khalti', 'cod'].includes(existingOrder.paymentMethod) ||
      existingOrder.paymentStatus !== 'paid'
    ) {
      return false
    }

    // Claim the email so repeated requests do not
    // normally send duplicate receipts.
    claimTime = new Date()

    const staleClaimTime = new Date(
      Date.now() - 5 * 60 * 1000
    )

    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,

        $or: [
          {
            receiptEmailStatus: {
              $in: ['not_sent', 'failed']
            }
          },
          {
            receiptEmailStatus: {
              $exists: false
            }
          },
          {
            receiptEmailStatus: 'sending',
            receiptEmailClaimedAt: {
              $lt: staleClaimTime
            }
          },
          {
            receiptEmailStatus: 'sending',
            receiptEmailClaimedAt: {
              $exists: false
            }
          }
        ]
      },
      {
        $set: {
          receiptEmailStatus: 'sending',
          receiptEmailClaimedAt: claimTime,
          receiptEmailError: ''
        }
      },
      {
        new: true
      }
    )

    // Another request has already sent or is sending the receipt.
    if (!claimedOrder) {
      return false
    }

    // Get complete booking and customer details.
    const order = await Order.findById(orderId)
      .populate('user', 'name email')
      .populate('items.car', 'name model year')

    if (!order) {
      throw new Error('Order could not be loaded.')
    }

    if (!order.user?.email) {
      throw new Error('Customer email address is unavailable.')
    }

    if (
      order.paymentStatus !== 'paid' ||
      !['esewa', 'khalti', 'cod'].includes(order.paymentMethod)
    ) {
      throw new Error('A recorded payment is required.')
    }

    // Check SMTP configuration.
    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS
    ) {
      throw new Error('SMTP email configuration is missing.')
    }

    const customerName =
      order.user.name || 'ZoomCar Customer'

    const bookingId = order._id.toString()

    const isConfirmed = [
      'confirmed',
      'completed'
    ].includes(order.status)

    const paymentMethod = getPaymentMethod(
      order.paymentMethod
    )

    const paymentReference =
      order.paymentMethod === 'cod'
        ? 'Cash payment recorded by ZoomCar'
        : (
            order.gatewayReference ||
            order.transactionId ||
            order.pidx ||
            'Not available'
          )

    // Prepare vehicle rows without duplicate names.
    const vehicleRows = (order.items || []).map(item => {
      const vehicleName = item.car
        ? getVehicleName(item.car.name, item.car.model)
        : 'Vehicle information unavailable'

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #eeeeee;">
            ${escapeHtml(vehicleName)}
          </td>
          <td style="padding:12px;border-bottom:1px solid #eeeeee;text-align:right;">
            ${escapeHtml(formatPrice(item.price))} / day
          </td>
        </tr>
      `
    }).join('')

    const issuedAt = new Date()

    const rentalDuration = formatRentalDuration(
      order.rentalDays
    )

    const subject = isConfirmed
      ? `ZoomCar Booking Confirmed & Payment Receipt - ${bookingId}`
      : `ZoomCar Payment Receipt - Booking Requires Review - ${bookingId}`

    let bookingMessage

    if (!isConfirmed) {
      bookingMessage =
        'Your payment was received, but your booking is not confirmed. Please contact ZoomCar support for assistance and refund arrangements.'
    } else if (order.paymentMethod === 'cod') {
      bookingMessage =
        'Your booking is confirmed and your cash payment has been recorded by ZoomCar. Thank you for completing your payment.'
    } else {
      bookingMessage =
        'Your payment has been verified and your vehicle booking is confirmed.'
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>

      <body style="margin:0;padding:20px;background:#f4f4f5;font-family:Arial,sans-serif;color:#222222;">

        <div style="max-width:650px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;">

          <div style="background:#171717;color:#ffffff;padding:28px;text-align:center;">
            <h1 style="margin:0;font-size:28px;letter-spacing:2px;">
              ZOOMCAR
            </h1>

            <p style="margin:10px 0 0;color:#e5e5e5;">
              Car Rental Service
            </p>
          </div>

          <div style="padding:28px;">

            <h2 style="margin-top:0;color:${isConfirmed ? '#15803d' : '#b45309'};">
              ${isConfirmed ? 'Booking Confirmed!' : 'Payment Received'}
            </h2>

            <p>Hello ${escapeHtml(customerName)},</p>

            <p style="line-height:1.6;color:#555555;">
              ${escapeHtml(bookingMessage)}
            </p>

            <h3 style="margin-top:28px;border-bottom:1px solid #eeeeee;padding-bottom:10px;">
              Booking Information
            </h3>

            <table style="width:100%;border-collapse:collapse;font-size:14px;">

              <tr>
                <td style="padding:10px 0;color:#777777;">Booking ID</td>
                <td style="padding:10px 0;text-align:right;font-weight:bold;">
                  ${escapeHtml(bookingId)}
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Booking Status</td>
                <td style="padding:10px 0;text-align:right;font-weight:bold;">
                  ${escapeHtml(order.status)}
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Pickup Date</td>
                <td style="padding:10px 0;text-align:right;">
                  ${escapeHtml(formatDate(order.rentalStartDate))}
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Return Date</td>
                <td style="padding:10px 0;text-align:right;">
                  ${escapeHtml(formatDate(order.rentalEndDate))}
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Rental Duration</td>
                <td style="padding:10px 0;text-align:right;">
                  ${escapeHtml(rentalDuration)}
                </td>
              </tr>

            </table>

            <h3 style="margin-top:28px;border-bottom:1px solid #eeeeee;padding-bottom:10px;">
              Vehicle Details
            </h3>

            <table style="width:100%;border-collapse:collapse;font-size:14px;">

              <tr>
                <th style="padding:12px;text-align:left;background:#f8f8f8;">
                  Vehicle
                </th>
                <th style="padding:12px;text-align:right;background:#f8f8f8;">
                  Rental Price
                </th>
              </tr>

              ${vehicleRows}

            </table>

            <h3 style="margin-top:28px;border-bottom:1px solid #eeeeee;padding-bottom:10px;">
              Payment Receipt
            </h3>

            <table style="width:100%;border-collapse:collapse;font-size:14px;">

              <tr>
                <td style="padding:10px 0;color:#777777;">Payment Method</td>
                <td style="padding:10px 0;text-align:right;">
                  ${escapeHtml(paymentMethod)}
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Payment Status</td>
                <td style="padding:10px 0;text-align:right;color:#15803d;font-weight:bold;">
                  PAID
                </td>
              </tr>

              <tr>
                <td style="padding:10px 0;color:#777777;">Payment Reference</td>
                <td style="padding:10px 0;text-align:right;word-break:break-all;">
                  ${escapeHtml(paymentReference)}
                </td>
              </tr>

              <tr>
                <td style="padding:16px 0;font-size:17px;font-weight:bold;">
                  Total Amount Paid
                </td>
                <td style="padding:16px 0;text-align:right;font-size:20px;font-weight:bold;color:#15803d;">
                  ${escapeHtml(formatPrice(order.total))}
                </td>
              </tr>

            </table>

            <p style="font-size:12px;color:#888888;margin-top:25px;">
              Receipt issued on ${escapeHtml(formatDate(issuedAt))}.
            </p>

            <p style="font-size:14px;line-height:1.6;color:#555555;">
              Please keep this email for your booking and payment records.
            </p>

          </div>

          <div style="background:#f8f8f8;padding:20px;text-align:center;color:#777777;font-size:12px;">
            <p style="margin:0;">
              Thank you for choosing ZoomCar.
            </p>
            <p style="margin:8px 0 0;">
              This is an automatically generated email. Please do not reply directly.
            </p>
          </div>

        </div>

      </body>
      </html>
    `

    const text = `
ZOOMCAR - ${isConfirmed ? 'Booking Confirmed' : 'Payment Received'}

Hello ${customerName},

${bookingMessage}

BOOKING INFORMATION
Booking ID: ${bookingId}
Booking Status: ${order.status}
Pickup Date: ${formatDate(order.rentalStartDate)}
Return Date: ${formatDate(order.rentalEndDate)}
Rental Duration: ${rentalDuration}

PAYMENT RECEIPT
Payment Method: ${paymentMethod}
Payment Status: PAID
Payment Reference: ${paymentReference}
Total Amount Paid: ${formatPrice(order.total)}

Receipt issued on ${formatDate(issuedAt)}.

Thank you for choosing ZoomCar.
    `

    const mailer = getTransporter()

    await mailer.sendMail({
      from:
        process.env.MAIL_FROM ||
        process.env.SMTP_USER,

      to: order.user.email,

      subject,

      text,
      html
    })

    // Mark receipt email as successfully sent.
    await Order.findOneAndUpdate(
      {
        _id: orderId,
        receiptEmailStatus: 'sending',
        receiptEmailClaimedAt: claimTime
      },
      {
        $set: {
          receiptEmailStatus: 'sent',
          receiptEmailSentAt: new Date(),
          receiptEmailError: ''
        },
        $unset: {
          receiptEmailClaimedAt: 1
        }
      }
    )

    console.log(
      `Booking receipt email sent for order ${bookingId}`
    )

    return true

  } catch (error) {
    console.error(
      'Booking receipt email error:',
      error.message
    )

    // Do not undo a successful payment if email delivery fails.
    // Keep the email retryable on a later request.
    if (claimTime) {
      await Order.findOneAndUpdate(
        {
          _id: orderId,
          receiptEmailStatus: 'sending',
          receiptEmailClaimedAt: claimTime
        },
        {
          $set: {
            receiptEmailStatus: 'failed',
            receiptEmailError: String(error.message).slice(0, 300)
          },
          $unset: {
            receiptEmailClaimedAt: 1
          }
        }
      ).catch(updateError => {
        console.error(
          'Could not update receipt email status:',
          updateError.message
        )
      })
    }

    return false
  }
}

module.exports = {
  sendBookingReceiptEmail
}