import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import Reveal from '../ui/Reveal'
import { editorial, unsplash, unsplashSrcSet } from '../../data/images'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Newsletter sign-up with inline validation and a success state. */
export default function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | error | success

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus('error')
      return
    }
    // Phase 1: no backend yet — the subscription is acknowledged locally.
    setStatus('success')
    setEmail('')
  }

  return (
    <section className="container-luxe pt-14 pb-6 lg:pt-20">
      <div className="relative overflow-hidden rounded-[28px] bg-[#1c1510] text-ivory shadow-[0_40px_80px_-44px_rgb(30_24_20/0.9)] lg:rounded-[32px]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_100%_0%,rgb(150_105_55/0.45),transparent_70%),radial-gradient(40%_50%_at_50%_100%,rgb(212_163_92/0.14),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M0 230 C 150 160, 270 300, 600 120" fill="none" stroke="#d4a35c" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        <path d="M0 256 C 170 190, 310 310, 600 156" fill="none" stroke="#d4a35c" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="grain absolute inset-0" aria-hidden="true" />
      <div className="relative grid gap-2 p-2 sm:p-3 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[600px]">
          <img
            src={unsplash(editorial.neutralKnits, 1200)}
            srcSet={unsplashSrcSet(editorial.neutralKnits, [600, 900, 1300])}
            sizes="(min-width: 1024px) 50vw, 100vw"
            alt="Neutral knitwear hanging on a rail"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#1c1510]/50" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[16px] border border-gold-light/40 sm:inset-6" />
        </div>

        <div className="flex items-center px-3 py-14 sm:px-8 lg:px-12 lg:py-20 xl:px-20">
          <div className="w-full max-w-lg">
            <Reveal>
              <p className="eyebrow mb-5 flex items-center gap-3 text-gold-light"><span aria-hidden="true" className="gold-rule" />The AVENZA Letter</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="font-display text-4xl leading-[1.05] sm:text-5xl">
                Be the first to <em className="lux-gold-text pr-[0.06em]">know.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="mt-5 text-[15px] leading-relaxed text-ivory/70">
                Join our list for early access to new collections, private sales and stories from the
                atelier. Enjoy 10% off your first order.
              </p>
            </Reveal>

            <Reveal delay={0.3}>
              <AnimatePresence mode="wait">
                {status === 'success' ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-10 flex items-start gap-4 rounded-[22px] border border-gold/30 bg-ivory/[0.05] p-6 backdrop-blur-sm"
                    role="status"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso">
                      <Check size={16} strokeWidth={1.5} />
                    </span>
                    <div>
                      <p className="font-display text-xl">Welcome to AVENZA.</p>
                      <p className="mt-1 text-[14px] text-ivory/70">
                        Your 10% welcome code is <strong className="rounded-md border border-dashed border-gold-light/60 px-1.5 font-medium tracking-wider text-gold-light">WELCOME10</strong>.
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={handleSubmit}
                    noValidate
                    exit={{ opacity: 0 }}
                    className="mt-10"
                  >
                    <label htmlFor="newsletter-email" className="sr-only">
                      Email address
                    </label>
                    <div
                      className={`flex items-center gap-2 rounded-full border bg-ivory/[0.06] p-1.5 pl-5 transition-[border-color,box-shadow] ${
                        status === 'error' ? 'border-[#e8a59c]' : 'border-gold-light/30 focus-within:border-gold-light/70 focus-within:shadow-[0_0_0_4px_rgb(212_163_92/0.15)]'
                      }`}
                    >
                      <input
                        id="newsletter-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (status === 'error') setStatus('idle')
                        }}
                        placeholder="Your email address"
                        autoComplete="email"
                        aria-invalid={status === 'error'}
                        aria-describedby="newsletter-help"
                        className="w-full min-w-0 bg-transparent py-2.5 text-[15px] text-ivory placeholder:text-ivory/40 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="lux-pill-gold group shrink-0 px-5 py-3 text-[11px] tracking-[0.18em] uppercase sm:px-6"
                      >
                        Subscribe
                        <ArrowRight
                          size={14}
                          strokeWidth={1.5}
                          className="transition-transform duration-500 group-hover:translate-x-1"
                        />
                      </button>
                    </div>
                    <p
                      id="newsletter-help"
                      className={`mt-3 pl-5 text-[12px] ${status === 'error' ? 'text-[#e8a59c]' : 'text-ivory/50'}`}
                    >
                      {status === 'error'
                        ? 'Please enter a valid email address.'
                        : 'By subscribing you agree to our Privacy Policy. Unsubscribe anytime.'}
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </Reveal>
          </div>
        </div>
      </div>
      </div>
    </section>
  )
}
