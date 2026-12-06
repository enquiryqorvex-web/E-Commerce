import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { Monogram } from './Logo'
import { unsplash, unsplashSrcSet } from '../../data/images'

const ease = [0.22, 1, 0.36, 1]

/**
 * The shared AVENZA inner-page header — used by every module (shop, collections,
 * bag, wishlist, account pages, orders, info pages) so they feel like one house.
 * A rounded espresso banner (the admin dashboard hero): breadcrumb, gold eyebrow,
 * word-by-word title reveal in gradient gold, flowing gold lines, a monogram
 * watermark and, when `image` is given, a rounded editorial photograph.
 */
export default function PageHeader({ title, intro, eyebrow, crumbs = [], image, imagePosition = 'object-center', children }) {
  const words = typeof title === 'string' ? title.split(' ') : null

  return (
    <header className="container-luxe pt-5 lg:pt-7">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease }}
        className="relative overflow-hidden rounded-[28px] bg-[#1c1510] text-ivory shadow-[0_34px_70px_-36px_rgb(30_24_20/0.85)]"
      >
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_130%_at_80%_30%,rgb(150_105_55/0.5),transparent_70%)]" />
        <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
          <motion.path d="M0 150 C 140 100, 260 210, 600 70" fill="none" stroke="#d4a35c" strokeWidth="0.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease }} />
          <motion.path d="M0 176 C 160 120, 300 220, 600 104" fill="none" stroke="#d4a35c" strokeWidth="0.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.2, ease }} />
        </svg>
        <div aria-hidden="true" className="grain absolute inset-0" />
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, rotate: -8, scale: 0.9 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          transition={{ duration: 1.6, ease }}
          className="pointer-events-none absolute -right-10 -bottom-24 text-gold/[0.09]"
        >
          <Monogram size={340} framed={false} />
        </motion.div>

        <div className={`relative grid gap-10 px-6 py-9 sm:px-10 lg:px-14 lg:py-12 ${image ? 'lg:grid-cols-[1fr_360px] lg:items-center xl:grid-cols-[1fr_420px]' : ''}`}>
          <div className="min-w-0">
            <motion.nav aria-label="Breadcrumb" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease }}>
              <ol className="flex flex-wrap items-center gap-1.5 text-[12px] text-ivory/55">
                <li>
                  <Link to="/" className="transition-colors hover:text-gold-light">
                    Home
                  </Link>
                </li>
                {crumbs.map((c) => (
                  <li key={c.label} className="flex items-center gap-1.5">
                    <ChevronRight size={12} strokeWidth={1.5} />
                    {c.to ? (
                      <Link to={c.to} className="transition-colors hover:text-gold-light">
                        {c.label}
                      </Link>
                    ) : (
                      <span className="text-gold-light" aria-current="page">
                        {c.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </motion.nav>

            <div className="mt-6 max-w-3xl">
              {eyebrow && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.8 }} className="mb-4 flex items-center gap-4">
                  <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2, duration: 0.8, ease }} className="h-px w-10 origin-left bg-gradient-to-r from-[#d4a35c] to-transparent" />
                  <p className="eyebrow text-gold-light">{eyebrow}</p>
                </motion.div>
              )}

              <h1 className="font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl" aria-label={typeof title === 'string' ? title : undefined}>
                {words ? (
                  words.map((word, i) => (
                    <span key={`${word}-${i}`} aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                      <motion.span
                        className={`inline-block ${i === words.length - 1 && words.length > 1 ? 'lux-gold-text pr-[0.06em] italic' : 'text-ivory'}`}
                        initial={{ y: '110%' }}
                        animate={{ y: 0 }}
                        transition={{ delay: 0.2 + i * 0.08, duration: 0.9, ease }}
                      >
                        {word}
                        {i < words.length - 1 ? ' ' : ''}
                      </motion.span>
                    </span>
                  ))
                ) : (
                  <motion.span className="inline-block" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.9, ease }}>
                    {title}
                  </motion.span>
                )}
              </h1>

              {intro && (
                <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.8, ease }} className="mt-5 max-w-xl text-[15px] leading-relaxed text-ivory/70">
                  {intro}
                </motion.p>
              )}
            </div>

            {children && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.8, ease }}>
                {children}
              </motion.div>
            )}
          </div>

          {image && (
            <motion.div
              initial={{ clipPath: 'inset(100% 0 0 0 round 22px)' }}
              animate={{ clipPath: 'inset(0% 0 0 0 round 22px)' }}
              transition={{ delay: 0.25, duration: 1.2, ease: [0.76, 0, 0.24, 1] }}
              className="relative hidden aspect-[4/3] overflow-hidden rounded-[22px] bg-espresso-soft shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] ring-1 ring-gold/30 lg:block"
            >
              <motion.img
                src={unsplash(image, 900)}
                srcSet={unsplashSrcSet(image, [500, 900, 1200])}
                sizes="420px"
                alt=""
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.25, duration: 1.8, ease }}
                className={`h-full w-full object-cover ${imagePosition}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/60 to-transparent" />
              <span className="absolute bottom-4 left-4 text-gold-light">
                <Monogram size={26} />
              </span>
            </motion.div>
          )}
        </div>
      </motion.div>
    </header>
  )
}
