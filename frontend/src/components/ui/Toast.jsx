import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Check } from 'lucide-react'
import { useStore } from '../../context/store-context'

export default function Toast() {
  const { toast } = useStore()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`flex max-w-md items-center gap-3 rounded-full py-2.5 pr-6 pl-2.5 text-[13px] tracking-wide text-ivory shadow-[0_24px_50px_-24px_rgb(30_24_20/0.85)] ${
              toast.tone === 'error'
                ? 'bg-sale'
                : 'border border-[#d4a35c]/25 bg-[#1c1510] bg-[radial-gradient(80%_120%_at_100%_0%,rgb(176_141_87/0.35),transparent_70%)]'
            }`}
          >
            {toast.tone === 'error' ? (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ivory/15">
                <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
              </span>
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso">
                <Check size={15} strokeWidth={2} className="shrink-0" />
              </span>
            )}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
