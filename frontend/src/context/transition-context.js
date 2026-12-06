import { createContext, useContext } from 'react'

export const TransitionContext = createContext(null)

/** `brandNavigate(to)` — navigate behind a short AVENZA branded transition. */
export const useBrandNavigate = () => {
  const ctx = useContext(TransitionContext)
  if (!ctx) throw new Error('useBrandNavigate must be used inside <BrandTransitionProvider>')
  return ctx.brandNavigate
}
