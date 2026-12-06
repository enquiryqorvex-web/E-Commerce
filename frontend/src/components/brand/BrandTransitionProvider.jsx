import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { TransitionContext } from '../../context/transition-context'
import { BrandMark } from './BrandLoader'

const PRELOAD = {
  '/login': () => import('../../pages/auth/Login'),
  '/register': () => import('../../pages/auth/Register'),
}

/** Long enough to register the brand, short enough not to feel like a delay. */
const MIN_DURATION = 650

/**
 * Provides `brandNavigate(to)`: shows an AVENZA branded curtain, preloads the
 * destination's code while it is visible, then navigates.
 */
export default function BrandTransitionProvider({ children }) {
  const navigate = useNavigate()
  const [active, setActive] = useState(false)
  const busy = useRef(false)

  const brandNavigate = useCallback(
    async (to) => {
      if (busy.current) return
      // Respect reduced-motion users: navigate immediately
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        navigate(to)
        return
      }
      busy.current = true
      setActive(true)
      const path = to.split('?')[0]
      await Promise.all([PRELOAD[path]?.().catch(() => {}), new Promise((r) => setTimeout(r, MIN_DURATION))])
      navigate(to)
      setTimeout(() => {
        setActive(false)
        busy.current = false
      }, 120)
    },
    [navigate],
  )

  const value = useMemo(() => ({ brandNavigate }), [brandNavigate])

  return (
    <TransitionContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {active && (
          <motion.div
            key="brand-curtain"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-ink"
            initial={{ clipPath: 'inset(100% 0 0 0)' }}
            animate={{ clipPath: 'inset(0% 0 0 0)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          >
            <BrandMark light label="Opening" />
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  )
}
