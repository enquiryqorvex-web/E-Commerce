import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { announcements } from '../../data/site'

/** Rotating promo messages above the navbar. */
export default function AnnouncementBar() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => setIndex((i) => (i + 1) % announcements.length), 4500)
    return () => clearInterval(id)
  }, [paused])

  const go = (dir) => setIndex((i) => (i + dir + announcements.length) % announcements.length)

  return (
    <div
      className="relative z-[60] border-b border-[#d4a35c]/25 bg-[#1c1510] bg-[radial-gradient(40%_220%_at_50%_0%,rgb(176_141_87/0.28),transparent_70%)] text-gold-light"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container-luxe flex h-9 items-center justify-between">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous announcement"
          className="rounded-full p-1 opacity-60 transition-[opacity,background-color] hover:bg-ivory/10 hover:opacity-100"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
        </button>

        <div className="relative h-full flex-1 overflow-hidden" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={index}
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '-100%', opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center text-center text-[10px] tracking-[0.25em] uppercase sm:text-[11px]"
            >
              {announcements[index]}
            </motion.p>
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next announcement"
          className="rounded-full p-1 opacity-60 transition-[opacity,background-color] hover:bg-ivory/10 hover:opacity-100"
        >
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
