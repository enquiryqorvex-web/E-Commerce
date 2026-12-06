import axios from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(/\/$/, '')

const TOKEN_KEY = 'avenza:token'

/**
 * Token storage. "Remember me" keeps the session in localStorage (survives
 * closing the browser); otherwise sessionStorage (ends with the tab).
 * An in-memory copy covers private mode where storage may be blocked.
 */
let memoryToken = null
const stores = () => {
  try {
    return [localStorage, sessionStorage]
  } catch {
    return []
  }
}
export const tokenStore = {
  get() {
    for (const store of stores()) {
      try {
        const value = store.getItem(TOKEN_KEY)
        if (value) return value
      } catch {
        /* blocked */
      }
    }
    return memoryToken
  },
  set(token, { remember = true } = {}) {
    memoryToken = token
    for (const store of stores()) {
      try {
        store.removeItem(TOKEN_KEY)
      } catch {
        /* blocked */
      }
    }
    if (!token) return
    try {
      ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
    } catch {
      /* storage unavailable — memory only */
    }
  },
  /** True if the current session was saved with "Remember me". */
  isRemembered() {
    try {
      return Boolean(localStorage.getItem(TOKEN_KEY))
    } catch {
      return false
    }
  },
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// A 401 on an authenticated request means the session is no longer valid
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new CustomEvent('avenza:session-expired'))
    }
    return Promise.reject(error)
  },
)

/** Unwraps the API's `{ success, data, meta }` envelope. */
export const unwrap = (response) => response.data

/**
 * Turns any Axios error into { message, fields, status } for the UI.
 * `fields` maps field names to messages from express-validator.
 */
export const toApiError = (error) => {
  if (!error.response) {
    return {
      status: 0,
      message: 'We can’t reach the AVENZA servers right now. Please check your connection and try again.',
      fields: {},
    }
  }
  const { status, data } = error.response
  const fields = Object.fromEntries((data?.errors ?? []).map((e) => [e.field, e.message]))
  return { status, message: data?.message ?? 'Something went wrong. Please try again.', fields }
}
