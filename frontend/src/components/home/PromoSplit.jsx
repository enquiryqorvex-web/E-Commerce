import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { unsplash, unsplashSrcSet } from '../../data/images'

/** Two side-by-side editorial promo tiles. */
export default function PromoSplit({ items }) {
  return (
    <section className="pt-20 lg:pt-28">
      <div className="container-luxe grid gap-3 sm:gap-5 md:grid-cols-2">
        {items.map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link to={item.to} className="group relative block aspect-[4/5] overflow-hidden rounded-[26px] bg-sand shadow-[0_34px_70px_-40px_rgb(80_55_25/0.8)] lg:aspect-[5/6]">
              <img
                src={unsplash(item.image, 1000)}
                srcSet={unsplashSrcSet(item.image, [600, 900, 1300])}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt={item.alt}
                loading="lazy"
                className={`h-full w-full object-cover transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-105 ${
                  item.imagePosition ?? ''
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/85 via-[#1c1510]/15 to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[18px] border border-gold-light/25 transition-colors duration-700 group-hover:border-gold-light/60 sm:inset-6" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-ivory sm:p-10">
                <p className="eyebrow mb-3 flex items-center gap-3 text-gold-light"><span aria-hidden="true" className="gold-rule" />{item.eyebrow}</p>
                <h3 className="font-display text-4xl leading-none sm:text-5xl">{item.title}</h3>
                <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-ivory/80">{item.text}</p>
                <span className="lux-pill-gold mt-6 gap-3 px-6 py-3 text-[11px] tracking-[0.18em] uppercase">
                  <span>{item.cta}</span>
                  <ArrowRight
                    size={14}
                    strokeWidth={1.5}
                    className="transition-transform duration-500 group-hover:translate-x-1.5"
                  />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
