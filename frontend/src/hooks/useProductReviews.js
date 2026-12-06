import { useCallback, useEffect, useState } from 'react'
import { reviewsApi } from '../api/endpoints'
import { normalizeReview } from '../api/normalize'

const PAGE_SIZE = 4
const EMPTY_SUMMARY = { average: 0, count: 0, breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } }

/**
 * Server-side reviews for a product: sorting, star filter and "load more".
 * Disabled (returns empty data) when the API is offline.
 */
export default function useProductReviews(slug, { enabled, sort, rating }) {
  const [state, setState] = useState({
    status: 'idle',
    reviews: [],
    total: 0,
    page: 1,
    summary: EMPTY_SUMMARY,
  })
  const [reloadKey, setReloadKey] = useState(0)

  // First page whenever the product, sort or filter changes
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    reviewsApi
      .list(slug, { sort, rating: rating ?? undefined, page: 1, limit: PAGE_SIZE })
      .then(({ data, meta }) => {
        if (cancelled) return
        setState({
          status: 'ready',
          reviews: data.map(normalizeReview),
          total: meta.total,
          page: 1,
          summary: meta.summary,
        })
      })
      .catch(() => !cancelled && setState((s) => ({ ...s, status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [enabled, slug, sort, rating, reloadKey])

  const loadMore = useCallback(async () => {
    const next = state.page + 1
    const { data } = await reviewsApi.list(slug, { sort, rating: rating ?? undefined, page: next, limit: PAGE_SIZE })
    setState((s) => ({ ...s, page: next, reviews: [...s.reviews, ...data.map(normalizeReview)] }))
  }, [slug, sort, rating, state.page])

  return {
    ...state,
    hasMore: state.reviews.length < state.total,
    loadMore,
    reload: () => setReloadKey((k) => k + 1),
  }
}
