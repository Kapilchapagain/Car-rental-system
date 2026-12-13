
import axios from 'axios'

const api = axios.create({
  baseURL: '/api'
})

// Add the current tab's authentication token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    // Don't redirect when login credentials are incorrect
    const isLoginRequest = err.config?.url?.includes('/auth/login')
    const isRegisterRequest = err.config?.url?.includes('/auth/register')

    if (
      err.response?.status === 401 &&
      !isLoginRequest &&
      !isRegisterRequest
    ) {
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')
      window.location.href = '/login'
    }

    return Promise.reject(err)
  }
)

export default api
