import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowDown } from 'lucide-react'
import Button from '../ui/Button'
import { useAuth } from '../../context/auth-context'
import { editorial, unsplash, unsplashSrcSet } from '../../data/images'

const ease = [0.22, 1, 0.36, 1]

const panels = [
  {
    label: 'Women',
    to: '/shop/women',
    image: editorial.heroWomen,
    alt: 'Woman in a grey check blazer and white shirt',
    position: 'object-[50%_30%]',
  },
  {
    label: 'Men',
    to: '/shop/men',
    image: editorial.heroMen,
    alt: 'Man in a camel suede jacket and denim',
    position: 'object-[50%_25%]',
    desktopOnly: true,
  },
]

/**
 * Full-bleed split editorial hero. On mobile a single image is shown;
 * from md upwards the Women and Men panels sit side by side.
 * It slides under the transparent navbar (negative top margin = navbar height).
 */
export default function HeroSection() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '8%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0]

  return (
    <section
      ref={ref}
      aria-label="The Winter Collection"
      className="relative -mt-16 h-[calc(100svh-2.25rem)] min-h-[600px] overflow-hidden bg-ink lg:-mt-20 lg:min-h-[680px]"
    >
      <div className="absolute inset-0 grid md:grid-cols-2">
        {panels.map((panel, i) => (
          <Link
            key={panel.label}
            to={panel.to}
            aria-label={`Shop ${panel.label}`}
            className={`group relative overflow-hidden ${panel.desktopOnly ? 'hidden md:block' : 'block'}`}
          >
            <motion.div className="absolute inset-x-0 -top-[10%] h-[120%]" style={{ y: imageY }}>
              <motion.img
                src={unsplash(panel.image, 1400)}
                srcSet={unsplashSrcSet(panel.image, [700, 1000, 1400, 1900])}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt={panel.alt}
                fetchPriority="high"
                initial={{ scale: 1.18 }}
                animate={{ scale: 1 }}
                transition={{ duration: 2.4, delay: i * 0.15, ease }}
                className={`h-full w-full object-cover ${panel.position} transition-[filter] duration-700 group-hover:brightness-110`}
              />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#1c1510]/55 via-[#1c1510]/20 to-[#1c1510]/75" />

            {/* Per-panel label on desktop */}
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1.4 + i * 0.1, ease }}
              className="absolute bottom-10 left-1/2 hidden -translate-x-1/2 rounded-full border border-ivory/30 bg-[#1c1510]/30 px-5 py-2.5 text-[11px] font-medium tracking-[0.3em] whitespace-nowrap text-ivory uppercase backdrop-blur-md transition-colors duration-500 group-hover:border-gold-light/70 group-hover:bg-[#1c1510]/55 group-hover:text-gold-light md:block"
            >
              <span>Explore {panel.label}</span>
            </motion.span>
          </Link>
        ))}
      </div>

      {/* Divider between panels */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 1.4, delay: 0.6, ease }}
        className="absolute inset-y-0 left-1/2 hidden w-px origin-top bg-gold-light/40 md:block"
      />

      {/* Centred headline + CTAs */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center px-6 pt-16 text-center text-ivory lg:pt-20"
      >
        {firstName && (
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.35, ease }}
            className="mb-5 font-display text-xl italic sm:text-2xl"
          >
            Welcome back, <span className="text-shimmer">{firstName}</span>
          </motion.p>
        )}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease }}
          className="mb-6 flex items-center gap-4"
        >
          <span className="h-px w-10 bg-gradient-to-l from-[#f0d6a4] to-transparent" />
          <p className="eyebrow rounded-full border border-[#f0d6a4]/40 bg-[#1c1510]/35 px-4 py-1.5 text-gold-light backdrop-blur-md">Autumn / Winter 2026</p>
          <span className="h-px w-10 bg-gradient-to-r from-[#f0d6a4] to-transparent" />
        </motion.div>

        <h1 className="font-display text-[15vw] leading-[0.92] font-normal tracking-tight sm:text-7xl md:text-8xl xl:text-[9.5rem]">
          {['The Winter', 'Collection'].map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.08em]">
              <motion.span
                className={`block ${i === 1 ? 'lux-gold-text italic pr-[0.06em]' : ''}`}
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1.2, delay: 0.65 + i * 0.12, ease }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.05, ease }}
          className="mt-6 max-w-md text-[15px] leading-relaxed text-ivory/85 sm:text-base"
        >
          Sculpted wool, supple leather and soft knits — a season of quiet confidence.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.2, ease }}
          className="pointer-events-auto mt-10 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:w-auto sm:flex-row sm:gap-4"
        >
          <Button to="/shop/women" variant="gold" className="sm:min-w-[200px]">
            Shop Women
          </Button>
          <Button to="/shop/men" variant="outline-light" className="sm:min-w-[200px]">
            Shop Men
          </Button>
        </motion.div>
      </motion.div>

      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="absolute bottom-8 left-1/2 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-ivory/30 bg-[#1c1510]/30 text-ivory backdrop-blur-md md:hidden"
      >
        <motion.div animate={{ y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <ArrowDown size={18} strokeWidth={1.25} />
        </motion.div>
      </motion.div>
    </section>
  )
}
