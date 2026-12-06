import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StoreContext } from './store-context'
import { useCatalog } from './catalog-context'
import { useAuth } from './auth-context'
import { cartApi, wishlistApi } from '../api/endpoints'
import { toApiError } from '../api/client'
import { summarizeGuestBag } from '../utils/pricing'

/**
 * Bag, wishlist and (offline) reviews.
 *
 * - Guests: stored in localStorage, exactly as before.
 * - Signed-in users with the API online: stored on the server
 *   (/api/cart, /api/wishlist). Anything added as a guest is merged into the
 *   account on sign-in.
 */
const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable (private mode) — keep in memory only */
  }
}

const isMongoId = (id) => /^[a-f0-9]{24}$/i.test(String(id))

/** API cart → bag lines used by the UI. */
const toLines = (cart) =>
  (cart?.items ?? []).map((i) => ({
    key: i.id,
    productId: i.product.id,
    size: i.size,
    color: i.color,
    quantity: i.quantity,
  }))

export default function StoreProvider({ children }) {
  const catalog = useCatalog()
  const { user, isAuthenticated } = useAuth()
  const remote = isAuthenticated && catalog.isOnline

  const [localBag, setLocalBag] = useState(() => load('avenza:bag', []))
  const [localWishlist, setLocalWishlist] = useState(() => load('avenza:wishlist', []))
  const [remoteBag, setRemoteBag] = useState([])
  // Full server cart (prices, discounts, delivery options, stock issues)
  const [remoteCart, setRemoteCart] = useState(null)
  const [remoteWishlist, setRemoteWishlist] = useState([])
  const [syncing, setSyncing] = useState(false)
  // Which signed-in user the remote bag/wishlist belong to (guards against showing stale data after switching accounts)
  const [remoteOwner, setRemoteOwner] = useState(null)
  const [userReviews, setUserReviews] = useState(() => load('avenza:reviews', {}))
  const [toast, setToast] = useState(null)
  const toastTimer = useRef()
  const syncedFor = useRef(null)

  /** Stores a cart response from the API. */
  const applyCart = useCallback((cart) => {
    setRemoteBag(toLines(cart))
    setRemoteCart(cart)
  }, [])

  useEffect(() => save('avenza:bag', localBag), [localBag])
  useEffect(() => save('avenza:wishlist', localWishlist), [localWishlist])
  useEffect(() => save('avenza:reviews', userReviews), [userReviews])

  const notify = useCallback((message, tone = 'success') => {
    clearTimeout(toastTimer.current)
    setToast({ message, tone, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  /* ─────────── Sign-in sync: merge guest data, then load the account's cart & wishlist ─────────── */
  useEffect(() => {
    if (!remote) {
      syncedFor.current = null
      return
    }
    if (syncedFor.current === user.id) return
    syncedFor.current = user.id

    const guestLines = localBag.filter((l) => isMongoId(l.productId) && catalog.getProductById(l.productId))
    const guestWishlist = localWishlist.filter((id) => isMongoId(id) && catalog.getProductById(id))

    let cancelled = false
    setSyncing(true)
    ;(async () => {
      try {
        const cart = guestLines.length
          ? await cartApi.merge(
              guestLines.map(({ productId, size, color, quantity }) => ({ productId, size, color, quantity })),
            )
          : await cartApi.get()
        for (const id of guestWishlist) await wishlistApi.add(id)
        const wishlist = await wishlistApi.get()
        if (cancelled) return

        applyCart(cart.data)
        setRemoteWishlist(wishlist.data.productIds.map(String))
        setRemoteOwner(user.id)
        // Guest data now lives in the account
        setLocalBag([])
        setLocalWishlist([])
        if (guestLines.length || guestWishlist.length) notify('Your bag and wishlist have been saved to your account')
      } catch (err) {
        if (!cancelled) notify(toApiError(err).message, 'error')
      } finally {
        if (!cancelled) setSyncing(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // Runs once per signed-in user; guest data is read at that moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remote, user?.id])

  // Hide lines for products that no longer exist (e.g. old sample ids once the API is live)
  const bag = useMemo(() => {
    const lines = remote ? (remoteOwner === user?.id ? remoteBag : []) : localBag
    return catalog.isReady ? lines.filter((l) => catalog.getProductById(l.productId)) : lines
  }, [remote, remoteOwner, user?.id, remoteBag, localBag, catalog])

  const wishlist = useMemo(
    () => (remote ? (remoteOwner === user?.id ? remoteWishlist : []) : localWishlist),
    [remote, remoteOwner, user?.id, remoteWishlist, localWishlist],
  )

  const stockFor = useCallback((productId, size) => catalog.getProductById(productId)?.stock?.[size] ?? 0, [catalog])

  /** Units of this product + size already in the bag. */
  const quantityInBag = useCallback(
    (productId, size) =>
      bag.filter((i) => i.productId === productId && i.size === size).reduce((s, i) => s + i.quantity, 0),
    [bag],
  )

  /**
   * Adds `quantity` units (capped to remaining stock).
   * Resolves to the number of units actually added (0 on failure).
   */
  const addToBag = useCallback(
    async (product, { size, color, quantity = 1 }) => {
      const available = stockFor(product.id, size) - quantityInBag(product.id, size)
      const adding = Math.min(quantity, available)

      if (adding <= 0) {
        notify(
          stockFor(product.id, size) === 0
            ? `Size ${size} is sold out`
            : `You already have all available stock of size ${size} in your bag`,
          'error',
        )
        return 0
      }

      if (remote) {
        try {
          const { data } = await cartApi.add({ productId: product.id, size, color, quantity: adding })
          applyCart(data)
        } catch (err) {
          notify(toApiError(err).message, 'error')
          return 0
        }
      } else {
        const key = `${product.id}:${size}:${color}`
        setLocalBag((items) => {
          const existing = items.find((i) => i.key === key)
          if (existing) return items.map((i) => (i.key === key ? { ...i, quantity: i.quantity + adding } : i))
          return [...items, { key, productId: product.id, size, color, quantity: adding }]
        })
      }

      notify(
        adding < quantity
          ? `Only ${adding} more available — added ${adding} to your bag`
          : `${product.name}${adding > 1 ? ` × ${adding}` : ''} added to your bag`,
      )
      return adding
    },
    [notify, quantityInBag, stockFor, remote, applyCart],
  )

  const removeFromBag = useCallback(
    async (key) => {
      if (remote) {
        try {
          applyCart((await cartApi.remove(key)).data)
        } catch (err) {
          notify(toApiError(err).message, 'error')
        }
        return
      }
      setLocalBag((items) => items.filter((i) => i.key !== key))
    },
    [remote, notify, applyCart],
  )

  const updateQuantity = useCallback(
    async (key, quantity) => {
      if (quantity <= 0) return removeFromBag(key)
      const line = bag.find((i) => i.key === key)
      if (!line) return
      const others = bag
        .filter((i) => i.key !== key && i.productId === line.productId && i.size === line.size)
        .reduce((s, i) => s + i.quantity, 0)
      const capped = Math.min(quantity, Math.max(1, stockFor(line.productId, line.size) - others))

      if (remote) {
        try {
          applyCart((await cartApi.update(key, capped)).data)
        } catch (err) {
          notify(toApiError(err).message, 'error')
        }
        return
      }
      setLocalBag((items) => items.map((i) => (i.key === key ? { ...i, quantity: capped } : i)))
    },
    [bag, remote, stockFor, notify, removeFromBag, applyCart],
  )

  /** Re-reads the server cart (e.g. after an order, or to price a delivery method). */
  const refreshBag = useCallback(
    async (params) => {
      if (!remote) return null
      try {
        const { data } = await cartApi.get(params)
        applyCart(data)
        return data
      } catch (err) {
        notify(toApiError(err).message, 'error')
        return null
      }
    },
    [remote, notify, applyCart],
  )

  /** Discount codes (signed-in only). Resolves to an error message, or null on success. */
  const applyCoupon = useCallback(
    async (code) => {
      try {
        const { data } = await cartApi.applyCoupon(code)
        applyCart(data)
        notify(`${data.coupon.code} applied`)
        return null
      } catch (err) {
        return toApiError(err).message
      }
    },
    [applyCart, notify],
  )

  const removeCoupon = useCallback(async () => {
    try {
      applyCart((await cartApi.removeCoupon()).data)
    } catch (err) {
      notify(toApiError(err).message, 'error')
    }
  }, [applyCart, notify])

  const toggleWishlist = useCallback(
    async (product) => {
      const saved = wishlist.includes(product.id)
      if (remote) {
        // Optimistic update, rolled back on failure
        setRemoteWishlist((ids) => (saved ? ids.filter((id) => id !== product.id) : [...ids, product.id]))
        try {
          const { data } = saved ? await wishlistApi.remove(product.id) : await wishlistApi.add(product.id)
          setRemoteWishlist(data.productIds.map(String))
        } catch (err) {
          setRemoteWishlist((ids) => (saved ? [...ids, product.id] : ids.filter((id) => id !== product.id)))
          notify(toApiError(err).message, 'error')
          return
        }
      } else {
        setLocalWishlist((ids) => (saved ? ids.filter((id) => id !== product.id) : [...new Set([...ids, product.id])]))
      }
      notify(saved ? 'Removed from your wishlist' : `${product.name} saved to your wishlist`)
    },
    [wishlist, remote, notify],
  )

  /** Wishlist → bag with a chosen size & colour. Resolves to true on success. */
  const moveToBag = useCallback(
    async (product, { size, color }) => {
      if (remote) {
        try {
          const { data } = await wishlistApi.moveToCart(product.id, { size, color })
          setRemoteWishlist(data.wishlist.productIds.map(String))
          applyCart(data.cart)
          notify(`${product.name} moved to your bag`)
          return true
        } catch (err) {
          notify(toApiError(err).message, 'error')
          return false
        }
      }
      const added = await addToBag(product, { size, color, quantity: 1 })
      if (!added) return false
      setLocalWishlist((ids) => ids.filter((id) => id !== product.id))
      notify(`${product.name} moved to your bag`)
      return true
    },
    [remote, applyCart, notify, addToBag],
  )

  /** Offline-mode reviews (when the API is online, reviews go to /api/products/:id/reviews). */
  const addReview = useCallback(
    (productId, review) => {
      setUserReviews((all) => ({
        ...all,
        [productId]: [
          {
            ...review,
            id: `${productId}-u${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            verified: false,
            helpful: 0,
            isUser: true,
          },
          ...(all[productId] ?? []),
        ],
      }))
      notify('Thank you — your review has been published')
    },
    [notify],
  )

  // Bag summary: from the server when signed in, computed locally for guests
  const cartSummary = useMemo(() => {
    if (remote) return remoteOwner === user?.id ? remoteCart : null
    const lines = bag.map((l) => ({ ...l, product: catalog.getProductById(l.productId) })).filter((l) => l.product)
    return summarizeGuestBag(lines)
  }, [remote, remoteOwner, user?.id, remoteCart, bag, catalog])

  const value = useMemo(
    () => ({
      mode: remote ? 'account' : 'guest',
      syncing,
      bag,
      bagCount: bag.reduce((sum, i) => sum + i.quantity, 0),
      addToBag,
      updateQuantity,
      removeFromBag,
      refreshBag,
      cartSummary,
      applyCoupon,
      removeCoupon,
      moveToBag,
      quantityInBag,
      wishlist,
      isWishlisted: (id) => wishlist.includes(id),
      toggleWishlist,
      getUserReviews: (productId) => userReviews[productId] ?? [],
      addReview,
      toast,
      notify,
    }),
    [remote, syncing, bag, addToBag, updateQuantity, removeFromBag, refreshBag, cartSummary, applyCoupon, removeCoupon, moveToBag, quantityInBag, wishlist, toggleWishlist, userReviews, addReview, toast, notify],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
