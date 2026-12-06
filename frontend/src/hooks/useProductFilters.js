import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  applyFilters,
  countActiveFilters,
  getFacets,
  parseFilters,
} from '../utils/productFilters'

/**
 * URL-backed filter state for a product listing.
 * `base` is the list for the current page (e.g. all Men's products).
 */
export default function useProductFilters(base) {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(params), [params])
  const results = useMemo(() => applyFilters(base, filters), [base, filters])
  const facets = useMemo(() => getFacets(base, filters), [base, filters])

  const commit = useCallback(
    (mutate) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          // Migrate the legacy Phase 1 key
          if (next.has('sub')) {
            if (!next.has('type')) next.set('type', next.get('sub'))
            next.delete('sub')
          }
          mutate(next)
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  /** Adds/removes a value from a multi-select facet (dept, type, size, color). */
  const toggleValue = useCallback(
    (key, value) =>
      commit((next) => {
        const current = next.get(key)?.split(',').filter(Boolean) ?? []
        const updated = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
        if (updated.length) next.set(key, updated.join(','))
        else next.delete(key)
      }),
    [commit],
  )

  /** Sets/clears a scalar param (q, sort, min, max). */
  const setValue = useCallback(
    (key, value) =>
      commit((next) => {
        if (value === null || value === undefined || value === '' || (key === 'sort' && value === 'featured')) {
          next.delete(key)
        } else {
          next.set(key, String(value))
        }
      }),
    [commit],
  )

  /** Sets the price range; values equal to the bounds are dropped from the URL. */
  const setPriceRange = useCallback(
    ([min, max]) =>
      commit((next) => {
        if (min <= facets.price.min) next.delete('min')
        else next.set('min', String(min))
        if (max >= facets.price.max) next.delete('max')
        else next.set('max', String(max))
      }),
    [commit, facets.price.min, facets.price.max],
  )

  /** Clears all facets and the price range (and the search query if `query: true`). Keeps sort. */
  const clearAll = useCallback(
    ({ query = false } = {}) =>
      commit((next) => {
        ;['dept', 'type', 'size', 'color', 'min', 'max', 'sub'].forEach((k) => next.delete(k))
        if (query) next.delete('q')
      }),
    [commit],
  )

  return {
    filters,
    results,
    facets,
    activeCount: countActiveFilters(filters),
    toggleValue,
    setValue,
    setPriceRange,
    clearAll,
  }
}
