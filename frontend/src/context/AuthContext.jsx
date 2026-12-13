
import { createContext, useContext, useState } from 'react'
import api from '../utils/api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('user'))
    } catch {
      return null
    }
  })

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })

    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data))

    setUser(data)
    return data
  }

  async function register(name, email, password) {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password
    })

    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data))

    setUser(data)
    return data
  }

  function logout() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    setUser(null)
  }

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
