import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowLeft, Eye, EyeOff, Heart, Package, ShieldCheck, Sparkles } from 'lucide-react'
import Logo, { Monogram } from '../ui/Logo'
import { editorial, unsplash, unsplashSrcSet } from '../../data/images'

const perks = [
  { icon: Sparkles, title: 'First look', text: 'Members-only previews of every new collection' },
  { icon: Heart, title: 'Everywhere', text: 'Your wishlist and bag on every device' },
  { icon: Package, title: 'Effortless', text: 'Order tracking, easy returns, saved addresses' },
]

const ease = [0.22, 1, 0.36, 1]

/** Backdrop rotation (each with its own focal point and caption). */
const SLIDES = [
  { id: editorial.winterRacks, pos: 'object-center', caption: 'The Winter Boutique' },
  { id: editorial.neutralKnits, pos: 'object-[50%_40%]', caption: 'Soft Knits' },
  { id: editorial.coatRail, pos: 'object-[50%_35%]', caption: 'Outerwear Edit' },
  { id: editorial.boutiqueRack, pos: 'object-[70%_50%]', caption: 'New Season Colour' },
  { id: editorial.whiteRail, pos: 'object-[50%_45%]', caption: 'Summer Whites' },
]
const SLIDE_MS = 6000
const HEADLINE = ['Style', 'Beyond']

/** Drifting gold dust (fixed at module load so it doesn't reshuffle on re-render). */
const DUST = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  size: 1 + (i % 3),
  duration: 9 + (i % 5) * 2.5,
  delay: (i % 7) * 1.1,
}))

/** Gold L-shaped corner accents for the form card. */
function Corners() {
  const base = 'pointer-events-none absolute h-6 w-6 border-gold'
  return (
    <>
      <span aria-hidden="true" className={`${base} -top-px -left-px border-t-2 border-l-2`} />
      <span aria-hidden="true" className={`${base} -top-px -right-px border-t-2 border-r-2`} />
      <span aria-hidden="true" className={`${base} -bottom-px -left-px border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${base} -right-px -bottom-px border-r-2 border-b-2`} />
    </>
  )
}

/**
 * Immersive layout shared by login, registration and password pages: a full-screen
 * crossfading editorial slideshow on espresso, the brand story on the left and the
 * form in a floating, gold-framed ivory card.
 */
export default function AuthLayout({ image, imagePosition = 'object-center', imageCaption = 'The Season Edit', eyebrow, title, subtitle, children, footer, backTo = null, backLabel = 'Back' }) {
  // Slow crossfading slideshow, starting with the page's own image
  const slides = [{ id: image, pos: imagePosition, caption: SLIDES.find((s) => s.id === image)?.caption ?? imageCaption }, ...SLIDES].filter(
    (s, i, all) => s.id && all.findIndex((o) => o.id === s.id) === i,
  )
  const [slide, setSlide] = useState(0)
  const reduceMotion = useReducedMotion()
  // A timeout per slide (not an interval) so jumping to a slide restarts its timer
  useEffect(() => {
    if (reduceMotion) return
    const id = setTimeout(() => setSlide((i) => (i + 1) % slides.length), SLIDE_MS)
    return () => clearTimeout(id)
  }, [reduceMotion, slide, slides.length])

  // Champagne spotlight that follows the pointer across the backdrop
  const mx = useMotionValue(-1000)
  const my = useMotionValue(-1000)
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${mx}px ${my}px, rgb(216 191 143 / 0.13), transparent 65%)`

  // Gentle 3D tilt of the form card toward the pointer
  const rx = useSpring(0, { stiffness: 120, damping: 20 })
  const ry = useSpring(0, { stiffness: 120, damping: 20 })
  const onPointerMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    mx.set(e.clientX)
    my.set(e.clientY)
  }
  const onCardMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 4)
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 4)
  }
  const resetTilt = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <div onPointerMove={onPointerMove} className="relative isolate min-h-screen overflow-hidden bg-espresso text-ivory">
      {/* ── Background: slideshow + warm overlays ── */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <AnimatePresence initial={false}>
          <motion.img
            key={slides[slide].id}
            src={unsplash(slides[slide].id, 1800)}
            srcSet={unsplashSrcSet(slides[slide].id, [800, 1400, 2000])}
            sizes="100vw"
            alt=""
            initial={{ opacity: 0, scale: 1.15 }}
            animate={{ opacity: 0.8, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.6 }, scale: { duration: 9, ease: 'linear' } }}
            className={`absolute inset-0 h-full w-full object-cover ${slides[slide].pos}`}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-espresso/70 via-espresso/55 to-espresso/95 lg:bg-gradient-to-r lg:from-espresso/25 lg:via-espresso/45 lg:to-espresso/90" />
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_80%_50%,rgb(176_141_87/0.22),transparent_70%)]" />
        <div className="grain absolute inset-0" />
        <motion.div className="absolute inset-0 hidden lg:block" style={{ background: spotlight }} />

        {/* Hollow AVENZA watermark along the bottom edge */}
        <p className="text-outline-gold absolute -bottom-[0.18em] left-1/2 hidden -translate-x-1/2 font-display text-[22vw] leading-none tracking-[0.08em] whitespace-nowrap select-none lg:block">
          AVENZA
        </p>

        {/* Floating gold dust */}
        {!reduceMotion &&
          DUST.map((d, i) => (
            <motion.span
              key={i}
              className="absolute rounded-full bg-gold-light shadow-[0_0_8px_2px_rgb(216_191_143/0.45)]"
              style={{ left: d.left, top: d.top, width: d.size, height: d.size }}
              animate={{ y: [0, -90, -180], opacity: [0, 0.85, 0] }}
              transition={{ duration: d.duration, delay: d.delay, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}

        {/* Slow-drifting gold glow */}
        <motion.div
          className="absolute -bottom-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-gold/20 blur-[120px]"
          animate={reduceMotion ? undefined : { x: [0, 80, 0], y: [0, -60, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <div className="container-luxe flex min-h-screen flex-col py-6 sm:py-8">
        {/* ── Top bar ── */}
        <header className="flex items-center justify-between gap-4">
          <Logo light variant="full" size="sm" to="/login" />
          <div className="flex items-center gap-5">
            {backTo && (
              <Link to={backTo} className="group inline-flex items-center gap-2 text-[11px] tracking-[0.18em] text-ivory/70 uppercase transition-colors hover:text-gold-light">
                <ArrowLeft size={14} strokeWidth={1.5} className="transition-transform duration-500 group-hover:-translate-x-1" />
                <span className="hidden sm:inline">{backLabel}</span>
              </Link>
            )}
            <p className="eyebrow hidden border border-gold/50 px-3 py-1.5 text-gold-light sm:block">AW 2026</p>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1fr_minmax(0,480px)] lg:gap-16 xl:grid-cols-[1fr_minmax(0,500px)] xl:gap-24">
          {/* ── Brand story (desktop) ── */}
          <section className="hidden lg:block" aria-hidden="true">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.8 }} className="mb-7 flex items-center gap-4">
              <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3, duration: 0.9, ease }} className="h-px w-12 origin-left bg-gold" />
              <p className="eyebrow text-gold-light">The AVENZA membership</p>
            </motion.div>

            <h2 className="font-display text-6xl leading-[0.98] tracking-tight xl:text-7xl 2xl:text-8xl">
              {HEADLINE.map((word, i) => (
                <span key={word} className="block overflow-hidden pb-[0.08em]">
                  <motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.3 + i * 0.12, duration: 1, ease }}>
                    {word}
                  </motion.span>
                </span>
              ))}
              <span className="block overflow-hidden pb-[0.12em]">
                <motion.span className="text-gold-foil block italic" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.55, duration: 1, ease }}>
                  Trends.
                </motion.span>
              </span>
            </h2>

            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.9, ease }} className="mt-7 max-w-md text-[15px] leading-relaxed text-ivory/75">
              Considered pieces, crafted to outlast the season. Sign in to continue your story with us.
            </motion.p>

            {/* Slide progress */}
            <div className="mt-9 flex items-center gap-4">
              <span className="font-display text-sm text-gold-light tabular-nums">{String(slide + 1).padStart(2, '0')}</span>
              <div className="flex gap-2">
                {slides.map(({ id }, i) => (
                  // Mouse shortcut to a slide; the section is decorative, so it stays out of the tab order
                  <span key={id} onClick={() => setSlide(i)} className="group/seg cursor-pointer py-2">
                    <span className="relative block h-px w-12 overflow-hidden bg-ivory/20 transition-colors group-hover/seg:bg-ivory/45">
                      {i === slide && (
                        <motion.span key={`p-${slide}`} className="absolute inset-y-0 left-0 bg-gold" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: reduceMotion ? 0 : SLIDE_MS / 1000, ease: 'linear' }} />
                      )}
                      {i < slide && <span className="absolute inset-0 bg-gold/60" />}
                    </span>
                  </span>
                ))}
              </div>
              <span className="font-display text-sm text-ivory/40 tabular-nums">{String(slides.length).padStart(2, '0')}</span>
            </div>
            <div className="mt-2 h-6 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={slides[slide].caption}
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{ duration: 0.6, ease }}
                  className="font-display text-lg text-ivory/80 italic"
                >
                  <span className="mr-2 text-[10px] tracking-[0.3em] text-gold-light/70 not-italic uppercase">Now showing</span>
                  {slides[slide].caption}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Membership perks */}
            <ul className="mt-12 grid max-w-2xl grid-cols-3 gap-3">
              {perks.map(({ icon: Icon, title: perk, text }, i) => (
                <motion.li
                  key={perk}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 + i * 0.12, duration: 0.8, ease }}
                  className="group border border-gold/25 bg-espresso/40 p-5 backdrop-blur-md transition-colors duration-500 hover:border-gold/60 hover:bg-espresso/60"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 text-gold-light transition-colors duration-500 group-hover:bg-gold group-hover:text-espresso">
                    <Icon size={15} strokeWidth={1.4} />
                  </span>
                  <p className="eyebrow mt-4 text-gold-light">{perk}</p>
                  <p className="mt-2 text-[13px] leading-snug text-ivory/70">{text}</p>
                </motion.li>
              ))}
            </ul>
          </section>

          {/* ── Form card ── */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.9, ease }}
            className="relative mx-auto w-full max-w-[500px] [perspective:1200px]"
          >
            <motion.div onPointerMove={onCardMove} onPointerLeave={resetTilt} style={{ rotateX: rx, rotateY: ry }} className="relative">
            {/* Offset gold frame behind the card */}
            <div aria-hidden="true" className="absolute inset-0 hidden translate-x-4 translate-y-4 border border-gold/40 sm:block" />
            {/* Champagne light orbiting the card's edge */}
            <div aria-hidden="true" className="gold-orbit absolute -inset-[1.5px]" />

            <div className="relative bg-ivory px-6 pt-14 pb-8 text-ink shadow-[0_50px_120px_-40px_rgb(0_0_0/0.85)] backdrop-blur-xl sm:px-11 sm:pb-10">
              <Corners />
              {/* Monogram medallion */}
              <div className="absolute -top-9 left-1/2 flex h-[72px] w-[72px] -translate-x-1/2 items-center justify-center rounded-full border border-gold bg-espresso text-gold-light shadow-[0_0_0_6px_rgb(245_242_236/0.97),0_18px_40px_-12px_rgb(30_24_20/0.7)]">
                <Monogram size={34} />
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 overflow-hidden text-ink/[0.035]">
                <Monogram size={260} framed={false} className="translate-x-16 translate-y-16" />
              </div>

              <div className="relative">
                {eyebrow && (
                  <div className="mb-4 flex items-center justify-center gap-3">
                    <span className="gold-rule rotate-180" />
                    <p className="eyebrow text-gold-deep">{eyebrow}</p>
                    <span className="gold-rule" />
                  </div>
                )}
                <h1 className="text-center font-display text-4xl leading-tight sm:text-[2.75rem]">{title}</h1>
                {subtitle && <p className="mx-auto mt-3 max-w-sm text-center text-[14px] leading-relaxed text-stone">{subtitle}</p>}
                <div className="mt-9">{children}</div>
                {footer && <div className="mt-9 border-t border-gold/25 pt-6 text-center text-[13px] text-stone">{footer}</div>}
              </div>
            </div>
            </motion.div>
          </motion.div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] tracking-[0.18em] text-ivory/55 uppercase lg:justify-between">
          <p>© AVENZA</p>
          <p className="flex items-center gap-2">
            <ShieldCheck size={13} strokeWidth={1.5} className="text-gold" /> Secure, encrypted sign-in
          </p>
        </footer>
      </div>
    </div>
  )
}

const inputBase = 'w-full border-b bg-transparent py-3 text-[15px] transition-colors duration-300 placeholder:text-taupe focus:outline-none'

/** Labelled input with inline error (bottom-border style). */
export function AuthField({ id, label, error, hint, icon: Icon, children, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="text-[11px] font-medium tracking-[0.2em] uppercase">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon size={16} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 text-taupe" />}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`peer ${inputBase} ${error ? 'border-sale' : 'border-ink/20'} ${Icon ? 'pl-7' : ''} ${children ? 'pr-10' : ''}`}
          {...props}
        />
        {/* Focus line sweeps in from the left in brand taupe */}
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-gold transition-transform duration-500 ease-[var(--ease-luxe)] peer-focus:scale-x-100" />
        {children}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-[12px] text-sale">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-[12px] text-taupe">{hint}</p>
      ) : null}
    </div>
  )
}

/** Password input with a show/hide toggle. */
export function PasswordField({ id, label = 'Password', error, hint, ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <AuthField id={id} label={label} error={error} hint={hint} type={visible ? 'text' : 'password'} {...props}>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute top-1/2 right-0 -translate-y-1/2 p-2 text-stone hover:text-ink"
      >
        {visible ? <EyeOff size={17} strokeWidth={1.5} /> : <Eye size={17} strokeWidth={1.5} />}
      </button>
    </AuthField>
  )
}

/** Error banner for whole-form messages. */
export function FormError({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="border-l-2 border-sale bg-sale/5 px-4 py-3 text-[13px] text-sale">
      {children}
    </p>
  )
}

/** Primary submit button with a busy state. */
export function SubmitButton({ busy, children, busyLabel = 'Please wait…', disabled }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      aria-busy={busy}
      className="btn-sheen group relative w-full overflow-hidden bg-ink py-4 text-[11px] font-medium tracking-[0.25em] text-ivory uppercase disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span aria-hidden="true" className="absolute inset-0 -translate-x-full bg-gradient-to-r from-espresso via-[#3a2c20] to-gold/70 transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:translate-x-0 group-disabled:hidden" />
      <span className="relative inline-flex items-center justify-center gap-3">
        {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border border-ivory/30 border-t-ivory" aria-hidden="true" />}
        {busy ? busyLabel : children}
      </span>
    </button>
  )
}
