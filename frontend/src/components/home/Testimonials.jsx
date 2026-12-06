import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'

const notes = [
  {
    quote: 'The quality is exceptional — the wool coat feels far more expensive than it is. I have had compliments every single time I wear it.',
    name: 'Amelia R.',
    city: 'London',
    piece: 'Double-faced wool coat',
  },
  {
    quote: 'Rare to find tailoring this polished that is also comfortable enough to wear all day. The fit was perfect straight out of the box.',
    name: 'James T.',
    city: 'New York',
    piece: 'Half-canvas suit',
  },
  {
    quote: 'Beautifully finished, beautifully packaged. It felt like opening a gift to myself — AVENZA has become my first stop every season.',
    name: 'Priya K.',
    city: 'Mumbai',
    piece: 'Silk evening dress',
  },
]

/** Client notes — a slow, auto-advancing quote carousel. */
export default function Testimonials() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (paused || reduceMotion) return
    const id = setInterval(() => setIndex((i) => (i + 1) % notes.length), 7000)
    return () => clearInterval(id)
  }, [paused, reduceMotion])

  const go = (dir) => setIndex((i) => (i + dir + notes.length) % notes.length)
  const note = notes[index]

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Client notes"
      className="container-luxe py-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-[28px] bg-[#1c1510] px-5 py-20 text-ivory shadow-[0_40px_80px_-44px_rgb(30_24_20/0.9)] sm:px-10 lg:rounded-[32px] lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_70%_at_50%_0%,rgb(150_105_55/0.45),transparent_70%),radial-gradient(40%_50%_at_100%_100%,rgb(212_163_92/0.16),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M0 230 C 150 160, 270 300, 600 120" fill="none" stroke="#d4a35c" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        <path d="M0 256 C 170 190, 310 310, 600 156" fill="none" stroke="#d4a35c" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="grain absolute inset-0" aria-hidden="true" />
      <div className="relative flex flex-col items-center text-center">
        <p className="eyebrow rounded-full border border-[#f0d6a4]/30 bg-ivory/[0.06] px-4 py-1.5 text-gold-light">Client notes</p>
        <span className="lux-icon mt-8 h-14 w-14 shadow-[0_10px_26px_-10px_rgb(212_163_92/0.9)]" aria-hidden="true"><Quote size={22} strokeWidth={1.25} /></span>

        <div className="mt-8 min-h-[13rem] max-w-4xl sm:min-h-[11rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.figure
              key={note.name}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <blockquote className="font-display text-2xl leading-snug italic sm:text-4xl">“{note.quote}”</blockquote>
              <figcaption className="mt-8 flex flex-col items-center gap-2">
                <span className="flex gap-1" role="img" aria-label="Rated 5 out of 5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={13} strokeWidth={1.25} className="fill-[#d4a35c] text-[#d4a35c]" />
                  ))}
                </span>
                <span className="text-[12px] font-medium tracking-[0.2em] uppercase">
                  {note.name} · {note.city}
                </span>
                <span className="text-[12px] text-ivory/55">Purchased: {note.piece}</span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-12 flex items-center gap-6">
          <button type="button" onClick={() => go(-1)} aria-label="Previous note" className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-ivory/[0.04] transition-all hover:border-transparent hover:bg-gradient-to-br hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso">
            <ChevronLeft size={18} strokeWidth={1.25} />
          </button>
          <div className="flex gap-2">
            {notes.map((n, i) => (
              <button
                key={n.name}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show note ${i + 1}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-10 bg-gradient-to-r from-[#f0d6a4] to-[#d4a35c]' : 'w-5 bg-ivory/25 hover:bg-gold-light/70'}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(1)} aria-label="Next note" className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-ivory/[0.04] transition-all hover:border-transparent hover:bg-gradient-to-br hover:from-[#f0d6a4] hover:to-[#d4a35c] hover:text-espresso">
            <ChevronRight size={18} strokeWidth={1.25} />
          </button>
        </div>
      </div>
      </div>
    </section>
  )
}
