import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { tokenStore } from '../../api/client'

const KEY = 'avenza:intro'
const LETTERS = 'AVENZA'.split('')
const ease = [0.22, 1, 0.36, 1]
const DURATION = 4500 // total time on screen before the curtain lifts

const seen = () => {
  if (window.location.pathname.startsWith('/admin')) return true // staff tools open straight away
  // Signed-out visitors always get the opening sequence before the sign-in page
  if (!tokenStore.get()) return false
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return true // storage blocked — never trap the visitor behind the intro
  }
}

/**
 * The AVENZA opening sequence, shown whenever a signed-out visitor opens the
 * site (and once per session for signed-in members): the monogram draws itself, the name rises letter by letter
 * out of a blur, a taupe rule sweeps across, the tagline settles — then the
 * curtain splits and lifts to reveal the page. Click or press any key to skip.
 */
export default function IntroSplash() {
  const reduceMotion = useReducedMotion()
  const [show, setShow] = useState(() => !seen())

  useEffect(() => {
    if (!show) return
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* ignore */
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const close = () => setShow(false)
    const timer = setTimeout(close, reduceMotion ? 900 : DURATION)
    window.addEventListener('keydown', close)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', close)
      document.body.style.overflow = prevOverflow
    }
  }, [show, reduceMotion])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          className="fixed inset-0 z-[200] cursor-pointer"
          onClick={() => setShow(false)}
          role="presentation"
          exit={{ pointerEvents: 'none' }}
        >
          {/* Split curtain — two halves that part on exit */}
          <motion.div className="absolute inset-x-0 top-0 h-1/2 bg-espresso" exit={{ y: '-100%' }} transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }} />
          <motion.div className="absolute inset-x-0 bottom-0 h-1/2 bg-espresso" exit={{ y: '100%' }} transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }} />
          <div className="grain absolute inset-0" aria-hidden="true" />

          {/* Soft radial glow behind the mark */}
          <motion.div
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(185,165,141,0.22) 0%, rgba(185,165,141,0) 65%)' }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.8, ease }}
          />

          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center text-ivory"
            exit={{ opacity: 0, scale: 1.06, filter: 'blur(6px)' }}
            transition={{ duration: 0.6, ease }}
            role="img"
            aria-label="AVENZA — Style Beyond Trends."
          >
            {/* Self-drawing monogram */}
            <motion.svg viewBox="0 0 48 48" width="76" height="76" fill="none" aria-hidden="true" initial="hidden" animate="show">
              <motion.rect
                x="1" y="1" width="46" height="46" stroke="currentColor" strokeWidth="0.8"
                variants={{ hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1, transition: { duration: 1.5, ease: 'easeInOut' } } }}
              />
              <motion.path
                d="M11 38 L24 9 L25.6 9 L13.8 38 Z" fill="currentColor"
                variants={{ hidden: { opacity: 0, y: 4 }, show: { opacity: 1, y: 0, transition: { delay: 0.8, duration: 0.85, ease } } }}
              />
              {[
                ['M24.8 9 L37.4 38', 1.0],
                ['M8.5 38 H17', 1.3],
                ['M33 38 H41', 1.4],
              ].map(([d, delay]) => (
                <motion.path
                  key={d} d={d} stroke="currentColor" strokeWidth="1.2"
                  variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { delay, duration: 0.8, ease: 'easeInOut' } } }}
                />
              ))}
              <motion.path
                d="M16.2 27.5 H42" stroke="#b9a58d" strokeWidth="1.6"
                variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { delay: 1.6, duration: 0.85, ease } } }}
              />
            </motion.svg>

            {/* Letter-by-letter wordmark */}
            <p className="mt-9 flex font-display text-5xl font-medium sm:text-7xl" aria-hidden="true">
              {LETTERS.map((letter, i) => (
                <span key={i} className="overflow-hidden px-[0.17em]">
                  <motion.span
                    className="block"
                    initial={{ y: '105%', opacity: 0, filter: 'blur(10px)' }}
                    animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                    transition={{ delay: 1.25 + i * 0.13, duration: 1.25, ease }}
                  >
                    {letter}
                  </motion.span>
                </span>
              ))}
            </p>

            {/* Sweeping rule + tagline */}
            <motion.span
              className="mt-7 h-px w-40 origin-center bg-gradient-to-r from-transparent via-gold to-transparent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 2.25, duration: 1.25, ease }}
              aria-hidden="true"
            />
            <motion.p
              className="mt-6 font-display text-lg italic text-beige sm:text-xl"
              initial={{ opacity: 0, y: 10, letterSpacing: '0.3em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.04em' }}
              transition={{ delay: 2.65, duration: 1.5, ease }}
              aria-hidden="true"
            >
              Style Beyond Trends.
            </motion.p>
          </motion.div>

          {/* Loading line along the bottom */}
          <motion.span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] bg-gold"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            exit={{ opacity: 0 }}
            transition={{ duration: (reduceMotion ? 900 : DURATION) / 1000, ease: 'linear' }}
          />
          <motion.p
            className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.3em] text-gold-light/60 uppercase"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 1.7 }}
          >
            Click to enter
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
