import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/client'

/**
 * Runs an async request whenever `deps` change.
 * Returns { data, meta, loading, error, reload }.
 */
export default function useApi(request, deps) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: '' })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    request()
      .then((res) => !cancelled && setState({ data: res.data, meta: res.meta ?? null, loading: false, error: '' }))
      .catch((err) => !cancelled && setState((s) => ({ ...s, loading: false, error: toApiError(err).message })))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) }
}
