import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Button from '../ui/Button'
import Reveal from '../ui/Reveal'
import { Monogram } from '../ui/Logo'
import { editorial, unsplash, unsplashSrcSet } from '../../data/images'

const pillars = [
  { value: 'Wool · Silk · Leather', label: 'Natural fibres first' },
  { value: 'Small-batch', label: 'Made in limited runs' },
  { value: 'Built to last', label: 'Designed beyond a season' },
]

/** "The AVENZA Philosophy" — layered parallax imagery beside the brand story. */
export default function BrandStory() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const backY = useTransform(scrollYProgress, [0, 1], ['6%', '-6%'])
  const frontY = useTransform(scrollYProgress, [0, 1], ['18%', '-18%'])

  return (
    <section ref={ref} className="relative mx-2 my-6 overflow-hidden rounded-[32px] border border-white/70 bg-sand bg-[radial-gradient(60%_60%_at_100%_0%,rgb(255_255_255/0.6),transparent_70%),radial-gradient(50%_50%_at_0%_100%,rgb(232_205_160/0.35),transparent_70%)] py-24 shadow-[0_30px_70px_-50px_rgb(80_55_25/0.6)] sm:mx-4 lg:mx-6 lg:py-36">
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 -left-40 -translate-y-1/2 text-[#9c6c2c]/[0.06]">
        <Monogram size={560} framed={false} />
      </div>

      <div className="container-luxe relative grid items-center gap-16 lg:grid-cols-2 lg:gap-24">
        {/* Layered images */}
        <div className="relative mx-auto w-full max-w-xl pb-24 sm:pb-32">
          <motion.div style={{ y: backY }} className="aspect-[4/5] w-[78%] overflow-hidden rounded-[26px] bg-beige shadow-[0_30px_60px_-36px_rgb(80_55_25/0.7)]">
            <img
              src={unsplash(editorial.neutralKnits, 900)}
              srcSet={unsplashSrcSet(editorial.neutralKnits, [500, 800, 1100])}
              sizes="(min-width: 1024px) 34vw, 78vw"
              alt="Neutral knitwear hanging on a rail"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </motion.div>
          <motion.div
            style={{ y: frontY }}
            className="absolute right-0 bottom-0 aspect-[3/4] w-[52%] overflow-hidden rounded-[22px] border-[8px] border-white/80 bg-beige shadow-[0_30px_60px_-25px_rgb(80_55_25/0.55)]"
          >
            <img
              src={unsplash(editorial.milanCoat, 700)}
              srcSet={unsplashSrcSet(editorial.milanCoat, [400, 700, 900])}
              sizes="(min-width: 1024px) 24vw, 52vw"
              alt="Woman in a powder-blue coat on a Milan street"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: -20 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-8 right-4 flex h-28 w-28 items-center justify-center rounded-full bg-[#1c1510] bg-[radial-gradient(80%_80%_at_100%_0%,rgb(176_141_87/0.45),transparent_70%)] text-center text-gold-light shadow-[0_18px_40px_-18px_rgb(30_24_20/0.8)] ring-1 ring-gold/60 ring-offset-4 ring-offset-sand sm:h-32 sm:w-32"
          >
            <span className="font-display text-sm leading-tight italic">
              Est.
              <span className="block text-3xl not-italic">2026</span>
            </span>
          </motion.div>
        </div>

        {/* Story */}
        <div>
          <Reveal>
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-gradient-to-r from-[#d4a35c] to-transparent" />
              <p className="eyebrow text-gold-deep">The AVENZA philosophy</p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="mt-6 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">
              Fewer, finer pieces — <span className="italic text-gold-foil">made to stay.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-lg text-[15px] leading-relaxed text-stone">
              AVENZA was founded on a simple belief: true style outlives the trend cycle. Every collection is designed in
              New York and cut from considered materials, so each piece earns its place in your wardrobe for years, not weeks.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <dl className="mt-12 grid gap-3 sm:grid-cols-3">
              {pillars.map((p) => (
                <div key={p.label} className="lux-card px-5 py-4">
                  <dt className="font-display text-xl">{p.value}</dt>
                  <dd className="mt-1 text-[12px] tracking-[0.12em] text-stone uppercase">{p.label}</dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={0.4} className="mt-12">
            <Button to="/pages/about" variant="outline">
              Discover our story
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
