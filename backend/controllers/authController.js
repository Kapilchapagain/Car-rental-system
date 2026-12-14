
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const crypto = require('crypto')
const nodemailer = require('nodemailer')

// ============================================
// GENERATE JWT TOKEN
// ============================================

const sign = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}


// ============================================
// FORMAT USER RESPONSE
// ============================================

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
})

const formatAuthResponse = (user) => ({
  ...formatUser(user),
  token: sign(user._id)
})


// ============================================
// REGISTER NEW USER
// ============================================

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {}

    // Validate input
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Name, email and password are required'
      })
    }

    const normalizedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    // Basic email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters'
      })
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      return res.status(400).json({
        message: 'Email already registered'
      })
    }

    // Always create a normal user.
    // Never accept the role from the registration request.
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: 'user'
    })

    return res.status(201).json(
      formatAuthResponse(user)
    )

  } catch (error) {
    // Handle duplicate email race condition
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Email already registered'
      })
    }

    console.error('Registration error:', error.message)

    return res.status(500).json({
      message: 'Registration failed. Please try again.'
    })
  }
}


// ============================================
// LOGIN USER
// ============================================

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {}

    // Validate input
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    // Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Compare password
    const isMatch = await user.matchPassword(password)

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Generate JWT token
    return res.json(
      formatAuthResponse(user)
    )

  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Login failed. Please try again.'
    })
  }
}


// ============================================
// GET CURRENT LOGGED-IN USER
// ============================================

exports.getMe = (req, res) => {
  return res.json(formatUser(req.user))
}



// ============================================
// UPDATE USER PROFILE
// ============================================

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body || {}

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: 'Name and email are required.'
      })
    }

    const normalizedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address.'
      })
    }

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: user._id }
    })

    if (existingUser) {
      return res.status(400).json({
        message: 'This email is already registered.'
      })
    }

    user.name = normalizedName
    user.email = normalizedEmail

    await user.save()

    return res.json({
      message: 'Profile updated successfully.',
      user: formatUser(user)
    })

  } catch (error) {
    console.error('Profile update error:', error)

    if (error.code === 11000) {
      return res.status(400).json({
        message: 'This email is already registered.'
      })
    }

    return res.status(500).json({
      message: 'Unable to update profile.'
    })
  }
}


// ============================================
// CHANGE PASSWORD
// ============================================

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {}

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        message: 'Both passwords are required.'
      })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'New password must contain at least 6 characters.'
      })
    }

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      })
    }

    const isMatch = await user.matchPassword(currentPassword)

    if (!isMatch) {
      return res.status(400).json({
        message: 'Current password is incorrect.'
      })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: 'New password must be different from the current password.'
      })
    }

    user.password = newPassword

    // User model automatically hashes the password.
    await user.save()

    return res.json({
      message: 'Password changed successfully.'
    })

  } catch (error) {
    console.error('Password change error:', error)

    return res.status(500).json({
      message: 'Unable to change password.'
    })
  }
}


/** ==========================================
 * EMAIL TRANSPORTER
 * ========================================== */

function getMailTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE === 'true',

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  })
}

/** ==========================================
 * FORGOT PASSWORD
 * ========================================== */

exports.forgotPassword = async (req, res) => {
  try {
    const email = req.body?.email

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        message: 'Please enter your email address.'
      })
    }

    // Verify email configuration.
    const requiredConfig = [
      'SMTP_HOST',
      'SMTP_USER',
      'SMTP_PASS',
      'CLIENT_URL'
    ]

    const missingConfig = requiredConfig.filter(
      key => !process.env[key]
    )

    if (missingConfig.length > 0) {
      console.error('Missing email configuration:', missingConfig)

      return res.status(500).json({
        message: 'Password reset email service is not configured.'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const user = await User.findOne({
      email: normalizedEmail
    }).select('+resetPasswordToken +resetPasswordExpires')

    // Do not reveal whether the email is registered.
    if (!user) {
      return res.json({
        message: 'If an account exists with this email, a password reset link has been sent.'
      })
    }

    // Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString('hex')

    // Store only the hashed token in MongoDB.
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex')

    // Set token expiration to 15 minutes.
    user.resetPasswordToken = hashedToken

    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    )

    await user.save()

    // Generate reset URL.
    const resetUrl =
      `${process.env.CLIENT_URL.replace(/\/$/, '')}` +
      `/reset-password/${resetToken}`

    // Send reset email.
    try {
      const transporter = getMailTransporter()

      await transporter.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: 'ZoomCar Password Reset',

        text:
          `Hello ${user.name},\n\n` +
          `We received a request to reset your ZoomCar password.\n\n` +
          `Use this link to reset your password:\n${resetUrl}\n\n` +
          `This link expires in 15 minutes and can only be used once.\n\n` +
          `If you did not request this, you can safely ignore this email.\n\n` +
          `ZoomCar Support`,

        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#333;">
            <h2 style="color:#dc2626;">ZoomCar Password Reset</h2>

            <p>Hello ${String(user.name).replace(/[&<>"']/g, char => ({
              '&': '&amp;',
              '<': '&lt;',
              '>': '&gt;',
              '"': '&quot;',
              "'": '&#39;'
            })[char])},</p>

            <p>We received a request to reset your ZoomCar account password.</p>

            <p>Click the button below to create a new password:</p>

            <p style="margin:30px 0;">
              <a
                href="${resetUrl}"
                style="background:#dc2626;color:white;padding:13px 22px;text-decoration:none;border-radius:8px;font-weight:bold;"
              >
                Reset Password
              </a>
            </p>

            <p>This link expires in <strong>15 minutes</strong> and can only be used once.</p>

            <p>If you did not request a password reset, you can safely ignore this email.</p>

            <hr style="border:none;border-top:1px solid #eee;margin:25px 0;" />

            <p style="color:#999;font-size:12px;">ZoomCar Support</p>
          </div>
        `
      })

    } catch (mailError) {
      // Invalidate token if email delivery fails.
      user.resetPasswordToken = undefined
      user.resetPasswordExpires = undefined
      await user.save()

      console.error('Password reset email error:', mailError.message)

      return res.status(502).json({
        message: 'Unable to send password reset email. Please try again.'
      })
    }

    return res.json({
      message: 'If an account exists with this email, a password reset link has been sent.'
    })

  } catch (error) {
    console.error('Forgot password error:', error)

    return res.status(500).json({
      message: 'Unable to process password reset request.'
    })
  }
}

/** ==========================================
 * RESET PASSWORD
 * ========================================== */

exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params
    const { newPassword } = req.body || {}

    if (
      typeof token !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        message: 'Invalid or expired password reset link.'
      })
    }

    if (
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      return res.status(400).json({
        message: 'Password must contain at least 6 characters.'
      })
    }

    // Hash the received token to find its database record.
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex')

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: {
        $gt: new Date()
      }
    }).select('+resetPasswordToken +resetPasswordExpires')

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired password reset link.'
      })
    }

    // Update password.
    // The User model automatically hashes it before saving.
    user.password = newPassword

    // Invalidate the reset token after successful use.
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined

    await user.save()

    return res.json({
      message: 'Password reset successfully. Please sign in with your new password.'
    })

  } catch (error) {
    console.error('Reset password error:', error)

    return res.status(500).json({
      message: 'Unable to reset password.'
    })
  }
}

