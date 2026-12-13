// backend/createAdmin.js
// ─────────────────────────────────────────────────────────────────────────────
// Run this script ONCE to create your first admin account:
//   node createAdmin.js
//
// Then log in at http://localhost:3000/login with these credentials
// and you'll automatically be redirected to /admin
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config()
const mongoose = require('mongoose')
const User     = require('./models/User')

// ── CHANGE THESE before running ──────────────────────────────────────────────
const ADMIN_NAME     = 'Admin'
const ADMIN_EMAIL    = 'admin@zoomcar.com'
const ADMIN_PASSWORD = 'admin@123'        // Change this!
// ─────────────────────────────────────────────────────────────────────────────


async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI)
    console.log('✅ Connected to MongoDB')

    let existing = await User.findOne({ email: ADMIN_EMAIL })

    if (existing) {
      existing.name = ADMIN_NAME
      existing.password = ADMIN_PASSWORD
      existing.role = 'admin'

      await existing.save()

      console.log('✅ Existing admin updated')
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin'
      })

      console.log('✅ Admin account created')
    }

    console.log('Email:', ADMIN_EMAIL)
    console.log('🎉 Admin setup completed')

  } catch (err) {
    console.error('❌ Error:', err.message)
  } finally {
    await mongoose.connection.close()
  }
}

createAdmin()
