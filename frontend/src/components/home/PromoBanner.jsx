import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import Button from '../ui/Button'
import Reveal from '../ui/Reveal'
import { unsplash, unsplashSrcSet } from '../../data/images'

/**
 * Full-bleed parallax promotional banner.
 * `align` positions the copy block left / centre / right.
 */
export default function PromoBanner({
  image,
  alt,
  eyebrow,
  title,
  text,
  cta = 'Shop now',
  to,
  align = 'left',
  imagePosition = 'object-center',
}) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  const alignment = {
    left: 'items-start text-left',
    center: 'items-center text-center mx-auto',
    right: 'items-start text-left md:ml-auto',
  }[align]

  return (
    <section ref={ref} className="container-luxe">
      <div className="relative h-[80svh] min-h-[520px] overflow-hidden rounded-[28px] bg-[#1c1510] shadow-[0_40px_80px_-44px_rgb(30_24_20/0.9)] lg:h-[88vh] lg:rounded-[32px]">
      <motion.div className="absolute inset-x-0 -top-[10%] h-[120%]" style={{ y }}>
        <img
          src={unsplash(image, 1600)}
          srcSet={unsplashSrcSet(image, [800, 1200, 1600, 2200])}
          sizes="100vw"
          alt={alt}
          loading="lazy"
          className={`h-full w-full object-cover ${imagePosition}`}
        />
      </motion.div>
      <div
        className={`absolute inset-0 ${
          align === 'center'
            ? 'bg-[#1c1510]/45'
            : 'bg-gradient-to-r from-[#1c1510]/80 via-[#1c1510]/35 to-transparent md:from-[#1c1510]/70'
        }`}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_80%_at_0%_100%,rgb(150_105_55/0.35),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 600 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M0 250 C 140 190, 260 300, 600 150" fill="none" stroke="#d4a35c" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        <path d="M0 272 C 160 210, 300 310, 600 182" fill="none" stroke="#d4a35c" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="relative flex h-full items-center px-6 sm:px-10 lg:px-16">
        <div className={`flex max-w-xl flex-col text-ivory ${alignment}`}>
          <Reveal>
            <p className="eyebrow mb-5 inline-block rounded-full border border-[#f0d6a4]/40 bg-[#1c1510]/40 px-4 py-1.5 text-gold-light backdrop-blur-md">{eyebrow}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="font-display text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">{title}</h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ivory/85">{text}</p>
          </Reveal>
          <Reveal delay={0.3} className="mt-10">
            <Button to={to} variant="gold">
              {cta}
            </Button>
          </Reveal>
        </div>
      </div>
      </div>
    </section>
  )
}
