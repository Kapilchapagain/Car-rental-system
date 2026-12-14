
import {
  createContext,
  useContext,
  useState,
  useEffect
} from 'react'

import api from '../utils/api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  const [authLoading, setAuthLoading] = useState(
    () => Boolean(sessionStorage.getItem('token'))
  )

  // ============================================
  // VERIFY EXISTING SESSION
  // ============================================

  useEffect(() => {
    let active = true

    async function verifySession() {
      const token = sessionStorage.getItem('token')

      if (!token) {
        sessionStorage.removeItem('user')
        setAuthLoading(false)
        return
      }

      try {
        const { data } = await api.get('/auth/me')

        if (!active) return

        setUser(data)

        sessionStorage.setItem(
          'user',
          JSON.stringify(data)
        )

      } catch (error) {
        if (!active) return

        console.error(
          'Session verification failed:',
          error.message
        )

        if (error.response?.status === 401) {
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
        }

        setUser(null)

      } finally {
        if (active) {
          setAuthLoading(false)
        }
      }
    }

    verifySession()

    return () => {
      active = false
    }
  }, [])

  // ============================================
  // LOGIN
  // ============================================

  async function login(email, password) {
    const { data } = await api.post('/auth/login', {
      email,
      password
    })

    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data))

    setUser(data)
    setAuthLoading(false)

    return data
  }

  // ============================================
  // REGISTER
  // ============================================

  async function register(name, email, password) {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password
    })

    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data))

    setUser(data)
    setAuthLoading(false)

    return data
  }

  // ============================================
  // UPDATE PROFILE
  // ============================================

  async function updateProfile(profileData) {
    const { data } = await api.put(
      '/auth/profile',
      profileData
    )

    const updatedUser = {
      ...user,
      ...data.user
    }

    setUser(updatedUser)

    sessionStorage.setItem(
      'user',
      JSON.stringify(updatedUser)
    )

    return data
  }

  // ============================================
  // CHANGE PASSWORD
  // ============================================

  async function changePassword(currentPassword, newPassword) {
    const { data } = await api.put(
      '/auth/change-password',
      {
        currentPassword,
        newPassword
      }
    )

    return data
  }

  // ============================================
  // LOGOUT
  // ============================================

  function logout() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')

    setUser(null)
    setAuthLoading(false)
  }

  // ============================================
  // USER ROLE
  // ============================================

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        updateProfile,
        changePassword,
        logout,
        isAdmin,
        authLoading
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
