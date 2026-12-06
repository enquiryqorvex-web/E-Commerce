import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import SectionHeading from '../ui/SectionHeading'
import { editorial, unsplash, unsplashSrcSet } from '../../data/images'

const looks = [
  { id: editorial.menStreet, title: 'Rooftop leather', to: '/shop/men', span: 'md:col-span-2 md:row-span-2', alt: 'Man in a leather jacket on a rooftop' },
  { id: editorial.accessories, title: 'The top-handle bag', to: '/shop/accessories', span: '', alt: 'Red top-handle leather bag' },
  { id: editorial.whiteRail, title: 'Crisp whites', to: '/shop/women', span: '', alt: 'White blouses on a rail' },
  { id: editorial.flatlay, title: 'Weekend layers', to: '/shop/new', span: '', alt: 'Denim and knitwear flat lay' },
  { id: editorial.store, title: 'Visit the maison', to: '/pages/about', span: '', alt: 'AVENZA boutique interior' },
]

/** #AvenzaStyle — an asymmetric editorial mosaic of shoppable looks. */
export default function Lookbook() {
  return (
    <section className="py-20 lg:py-28">
      <div className="container-luxe">
        <SectionHeading
          eyebrow="#AvenzaStyle"
          title={
            <>
              The Lookbook <span className="text-gold-foil italic">— worn well</span>
            </>
          }
          description="How our community styles the season. Tap a look to shop the edit."
          linkTo="/collections"
          linkLabel="All collections"
        />

        <ul className="grid auto-rows-[220px] grid-cols-2 gap-3 sm:auto-rows-[280px] sm:gap-5 md:grid-cols-4">
          {looks.map((look, i) => (
            <motion.li
              key={look.id}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              className={`${look.span} ${i === 0 ? 'col-span-2 row-span-2' : ''}`}
            >
              <Link to={look.to} className="group relative block h-full overflow-hidden rounded-[22px] bg-sand shadow-[0_24px_50px_-34px_rgb(80_55_25/0.75)]">
                <span className="absolute top-3 left-3 z-10 rounded-full bg-[#1c1510]/70 px-2.5 py-1 text-[10px] tracking-[0.2em] text-gold-light tabular-nums backdrop-blur-sm sm:top-4 sm:left-4">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <img
                  src={unsplash(look.id, i === 0 ? 1200 : 700)}
                  srcSet={unsplashSrcSet(look.id, i === 0 ? [700, 1000, 1400] : [400, 700, 900])}
                  sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  alt={look.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/0 to-transparent transition-colors duration-700 group-hover:from-[#1c1510]/85 group-hover:via-[#1c1510]/30" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[16px] border border-gold-light/0 transition-colors duration-700 group-hover:border-gold-light/50" />
                <div className="absolute inset-x-0 bottom-0 flex translate-y-3 items-end justify-between gap-3 p-4 text-ivory opacity-0 transition-all duration-700 ease-[var(--ease-luxe)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:p-6">
                  <span className="font-display text-xl sm:text-2xl">{look.title}</span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f0d6a4] to-[#d4a35c] text-espresso shadow-[0_6px_14px_-6px_rgb(212_163_92/0.9)]">
                    <ArrowUpRight size={16} strokeWidth={1.5} />
                  </span>
                </div>
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}
