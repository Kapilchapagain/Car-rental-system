
import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext()

const EMPTY_DATES = {
  rentalStartDate: '',
  rentalEndDate: ''
}

// Safely load saved data
function loadSavedData(key, fallback) {
  try {
    const saved = localStorage.getItem(key)

    return saved ? JSON.parse(saved) : fallback
  } catch (error) {
    console.error(`Unable to load ${key}:`, error)
    return fallback
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(
    () => loadSavedData('zoomcar-cart', [])
  )

  const [wishlistItems, setWishlistItems] = useState(
    () => loadSavedData('zoomcar-wishlist', [])
  )

  // Shared rental dates
  const [rentalDates, setRentalDatesState] = useState(
    () => loadSavedData('zoomcar-rental-dates', EMPTY_DATES)
  )

  // Save cart
  useEffect(() => {
    localStorage.setItem(
      'zoomcar-cart',
      JSON.stringify(cartItems)
    )
  }, [cartItems])

  // Save wishlist
  useEffect(() => {
    localStorage.setItem(
      'zoomcar-wishlist',
      JSON.stringify(wishlistItems)
    )
  }, [wishlistItems])

  // Save rental dates
  useEffect(() => {
    localStorage.setItem(
      'zoomcar-rental-dates',
      JSON.stringify(rentalDates)
    )
  }, [rentalDates])

  // Update rental dates without losing the other date
  function setRentalDates(dates) {
    setRentalDatesState(prev => ({
      ...prev,
      ...dates
    }))
  }

  // Clear rental dates
  function clearRentalDates() {
    setRentalDatesState(EMPTY_DATES)
  }

  // Add vehicle to cart
  const addToCart = (car) => {
    setCartItems(prev =>
      prev.find(c => c._id === car._id)
        ? prev
        : [...prev, { ...car, qty: 1 }]
    )
  }

  // Remove vehicle
  const removeFromCart = (id) => {
    setCartItems(prev =>
      prev.filter(c => c._id !== id)
    )
  }

  // Clear cart after successful booking
  const clearCart = () => {
    setCartItems([])
    clearRentalDates()
  }

  // Wishlist
  const toggleWishlist = (car) => {
    setWishlistItems(prev =>
      prev.find(c => c._id === car._id)
        ? prev.filter(c => c._id !== car._id)
        : [...prev, car]
    )
  }

  const isInWishlist = (id) =>
    wishlistItems.some(c => c._id === id)

  const cartTotal = cartItems.reduce(
    (sum, car) => sum + Number(car.price || 0),
    0
  )

  return (
    <CartContext.Provider
      value={{
        cartItems,
        wishlistItems,
        rentalDates,
        setRentalDates,
        clearRentalDates,
        addToCart,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
        cartTotal
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
