
import { Routes, Route, Navigate } from 'react-router-dom'

import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

// Layout
import Navbar from './components/Navbar/Navbar'
import Footer from './components/Footer/Footer'

// Public Pages
import HomePage from './pages/HomePage'
import InventoryPage from './pages/InventoryPage'
import CarDetailPage from './pages/CarDetailPage'
import CheckoutPage from './pages/CheckoutPage'
import OrdersPage from './pages/OrdersPage'
import ContactPage from './pages/ContactPage'
import { BlogListPage, BlogDetailPage } from './pages/BlogPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'

// Profile Pages
import AdminProfile from './pages/admin/AdminProfile'
import CustomerProfile from './pages/CustomerProfile'

// Payment Pages
import EsewaSuccessPage from './pages/EsewaSuccessPage'
import PaymentFailedPage from './pages/PaymentFailedPage'
import KhaltiSuccessPage from './pages/KhaltiSuccessPage'

// Admin Pages
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCars from './pages/admin/AdminCars'
import AdminOrders from './pages/admin/AdminOrders'
import AdminBlogs from './pages/admin/AdminBlogs'
import AdminUsers from './pages/admin/AdminUsers'


import { ForgotPasswordPage, ResetPasswordPage } from './pages/PasswordResetPages'


// ============================================
// LOADING SCREEN
// ============================================

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}


// ============================================
// CUSTOMER-ONLY ROUTE
// ============================================

function CustomerOnlyRoute({ children }) {
  const { user, isAdmin, authLoading } = useAuth()

  if (authLoading) {
    return <LoadingScreen />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Prevent administrators from accessing customer pages.
  if (isAdmin || user.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  return children
}


// ============================================
// PUBLIC LAYOUT
// ============================================

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />

      <div className="pt-16">
        {children}
      </div>

      <Footer />
    </>
  )
}


// ============================================
// MAIN APP
// ============================================

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>

        <Routes>

          {/* ================================== */}
          {/* PUBLIC PAGES */}
          {/* ================================== */}

          <Route
            path="/"
            element={
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            }
          />

          <Route
            path="/inventory"
            element={
              <PublicLayout>
                <InventoryPage />
              </PublicLayout>
            }
          />

          <Route
            path="/car/:id"
            element={
              <PublicLayout>
                <CarDetailPage />
              </PublicLayout>
            }
          />

          <Route
            path="/blog"
            element={
              <PublicLayout>
                <BlogListPage />
              </PublicLayout>
            }
          />

          <Route
            path="/blog/:id"
            element={
              <PublicLayout>
                <BlogDetailPage />
              </PublicLayout>
            }
          />

          <Route
            path="/contact"
            element={
              <PublicLayout>
                <ContactPage />
              </PublicLayout>
            }
          />


          {/* ================================== */}
          {/* CUSTOMER-ONLY PAGES */}
          {/* ================================== */}

          <Route
            path="/checkout"
            element={
              <CustomerOnlyRoute>
                <PublicLayout>
                  <CheckoutPage />
                </PublicLayout>
              </CustomerOnlyRoute>
            }
          />

          <Route
            path="/orders"
            element={
              <CustomerOnlyRoute>
                <PublicLayout>
                  <OrdersPage />
                </PublicLayout>
              </CustomerOnlyRoute>
            }
          />


          {/* PASSWORD RECOVERY */}

<Route
  path="/forgot-password"
  element={<ForgotPasswordPage />}
/>

<Route
  path="/reset-password/:token"
  element={<ResetPasswordPage />}
/>

          {/* Customer Profile */}

          <Route
            path="/profile"
            element={
              <CustomerOnlyRoute>
                <PublicLayout>
                  <CustomerProfile />
                </PublicLayout>
              </CustomerOnlyRoute>
            }
          />


          {/* ================================== */}
          {/* PAYMENT PAGES */}
          {/* ================================== */}

          <Route
            path="/payment/esewa/success"
            element={
              <PublicLayout>
                <EsewaSuccessPage />
              </PublicLayout>
            }
          />

          <Route
            path="/payment/failed"
            element={
              <PublicLayout>
                <PaymentFailedPage />
              </PublicLayout>
            }
          />

          <Route
            path="/payment/khalti/success"
            element={
              <PublicLayout>
                <KhaltiSuccessPage />
              </PublicLayout>
            }
          />


          {/* ================================== */}
          {/* AUTHENTICATION PAGES */}
          {/* ================================== */}

          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />


          {/* ================================== */}
          {/* ADMIN PANEL */}
          {/* ================================== */}

          <Route
            path="/admin"
            element={<AdminLayout />}
          >

            <Route
              index
              element={<AdminDashboard />}
            />

            <Route
              path="cars"
              element={<AdminCars />}
            />

            <Route
              path="orders"
              element={<AdminOrders />}
            />

            <Route
              path="blogs"
              element={<AdminBlogs />}
            />

            <Route
              path="users"
              element={<AdminUsers />}
            />

            {/* Admin Profile */}

            <Route
              path="profile"
              element={<AdminProfile />}
            />

          </Route>

        </Routes>

      </CartProvider>
    </AuthProvider>
  )
}
