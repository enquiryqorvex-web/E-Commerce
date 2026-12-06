import { useCallback, useEffect, useMemo, useState } from 'react'
import { CatalogContext } from './catalog-context'
import { createCatalog } from '../data/catalog'
import { sampleProducts } from '../data/products'
import { productsApi } from '../api/endpoints'
import { normalizeProduct } from '../api/normalize'

const PAGE_SIZE = 100

/** Loads every product from the API (paging through if there are many). */
const fetchAllProducts = async () => {
  const all = []
  for (let page = 1; ; page++) {
    const { data, meta } = await productsApi.list({ page, limit: PAGE_SIZE })
    all.push(...data)
    if (!meta || page >= meta.pages) break
  }
  return all.map(normalizeProduct)
}

/** Resolves to the next catalogue state — API data, or the sample catalogue if the API is down. */
const loadCatalog = async () => {
  try {
    return { status: 'ready', source: 'api', products: await fetchAllProducts() }
  } catch (err) {
    console.warn('[AVENZA] API unavailable — using the built-in sample catalogue.', err.message)
    return { status: 'ready', source: 'sample', products: sampleProducts }
  }
}

/**
 * Provides the product catalogue. Loads it from the API once on start-up;
 * if the API can't be reached, falls back to the built-in sample catalogue
 * so the storefront keeps working (cart sync, sign-in and checkout need the API).
 */
export default function CatalogProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', source: null, products: [] })

  useEffect(() => {
    let cancelled = false
    loadCatalog().then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  /** Re-fetches products in the background (e.g. after an order changes stock). */
  const refresh = useCallback(async () => setState(await loadCatalog()), [])

  // While the API is unreachable (e.g. the backend was started after the page
  // loaded), keep retrying quietly so sign-in comes back without a page refresh.
  const offline = state.source === 'sample'
  useEffect(() => {
    if (!offline) return
    let cancelled = false
    const retry = async () => {
      const next = await loadCatalog()
      if (!cancelled && next.source === 'api') setState(next)
    }
    const id = setInterval(retry, 5000)
    window.addEventListener('focus', retry)
    return () => {
      cancelled = true
      clearInterval(id)
      window.removeEventListener('focus', retry)
    }
  }, [offline])

  const value = useMemo(
    () => ({
      status: state.status,
      source: state.source,
      isReady: state.status === 'ready',
      isOnline: state.source === 'api',
      refresh,
      ...createCatalog(state.products),
    }),
    [state, refresh],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
