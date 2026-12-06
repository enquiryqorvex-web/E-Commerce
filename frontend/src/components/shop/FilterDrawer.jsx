import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import useLockBodyScroll from '../../utils/useLockBodyScroll'

/** Slide-over container for filters on mobile / tablet. */
export default function FilterDrawer({ open, onClose, onClear, activeCount, resultCount, children }) {
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <motion.div
            className="absolute inset-0 bg-espresso/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="lux-canvas absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-hidden shadow-[-30px_0_60px_-30px_rgb(30_24_20/0.5)] sm:inset-y-3 sm:right-3 sm:rounded-[28px]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="lux-card-dark m-3 mb-0 flex h-16 shrink-0 items-center justify-between rounded-[22px] px-5">
              <p className="relative flex items-center gap-3 text-[12px] font-medium tracking-[0.22em] uppercase">
                <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-[#d4a35c] to-transparent" />
                Filters {activeCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] px-1.5 text-[10px] tracking-normal text-espresso">{activeCount}</span>}
              </p>
              <button type="button" onClick={onClose} aria-label="Close filters" className="relative -mr-1 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-gold-light transition-colors hover:bg-white/15 hover:text-ivory">
                <X size={20} strokeWidth={1.25} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">{children}</div>

            <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-[#eadfcd] bg-white/60 p-4 backdrop-blur">
              <button
                type="button"
                onClick={onClear}
                disabled={activeCount === 0}
                className="rounded-full border border-[#d9c7a8] bg-white/70 py-4 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors hover:border-[#1c1510] hover:bg-[#1c1510] hover:text-gold-light disabled:opacity-30"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c] py-4 text-[11px] font-semibold tracking-[0.22em] text-espresso uppercase shadow-[0_12px_28px_-12px_rgb(212_163_92/0.9)] transition-transform hover:-translate-y-0.5"
              >
                Show {resultCount} {resultCount === 1 ? 'result' : 'results'}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
