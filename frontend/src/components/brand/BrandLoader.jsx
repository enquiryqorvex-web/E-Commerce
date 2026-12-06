import { motion } from 'framer-motion'
import { Monogram, Wordmark } from '../ui/Logo'

/**
 * AVENZA loading mark: monogram + wordmark with a slim progress line.
 * Used for route loading, session checks and the branded transition.
 */
export function BrandMark({ light = false, label = 'Loading' }) {
  return (
    <div className={`flex flex-col items-center ${light ? 'text-ivory' : 'text-ink'}`} role="status" aria-label={label}>
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <Monogram size={56} />
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.45 }} className="mt-5">
        <Wordmark className="text-2xl" />
      </motion.div>
      <div className={`relative mt-6 h-px w-28 overflow-hidden ${light ? 'bg-ivory/20' : 'bg-ink/10'}`} aria-hidden="true">
        <motion.span
          className="absolute inset-y-0 left-0 w-1/3 bg-brand-taupe"
          animate={{ x: ['-100%', '300%'] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  )
}

/** Full-height loader for Suspense fallbacks and session checks. */
export default function BrandLoader({ fullScreen = false, label }) {
  return (
    <div className={`flex items-center justify-center bg-ivory ${fullScreen ? 'min-h-screen' : 'min-h-[60vh]'}`}>
      <BrandMark label={label} />
    </div>
  )
}
