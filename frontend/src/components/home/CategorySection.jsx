import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import SectionHeading from '../ui/SectionHeading'
import { unsplash, unsplashSrcSet } from '../../data/images'

/** Featured collections — tall editorial tiles with a hover reveal. */
export default function CategorySection({
  collections,
  eyebrow = 'Curated for you',
  title = 'Featured Collections',
  description,
  showHeading = true,
}) {
  return (
    <section className="py-20 lg:py-28">
      <div className="container-luxe">
        {showHeading && (
          <SectionHeading
            eyebrow={eyebrow}
            title={title}
            description={description}
            linkTo="/collections"
            linkLabel="All collections"
          />
        )}

        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {collections.map((c, i) => (
            <motion.li
              key={c.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className={i % 2 === 1 ? 'lg:mt-16' : ''}
            >
              <Link to={c.to} className="group relative block aspect-[3/4] overflow-hidden rounded-[22px] bg-sand shadow-[0_30px_60px_-36px_rgb(80_55_25/0.75)] ring-1 ring-white/70 transition-[transform,box-shadow] duration-700 ease-[var(--ease-luxe)] hover:-translate-y-1 hover:shadow-[0_40px_70px_-36px_rgb(80_55_25/0.85)] sm:aspect-[2/3]">
                <img
                  src={unsplash(c.image, 800)}
                  srcSet={unsplashSrcSet(c.image, [400, 700, 1000])}
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  alt={`${c.title} collection`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/85 via-[#1c1510]/0 to-[#1c1510]/0 transition-opacity duration-700 group-hover:from-[#1c1510]/90" />
                {/* Inset gold frame that draws in on hover */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[16px] border border-gold-light/0 transition-all duration-700 ease-[var(--ease-luxe)] group-hover:inset-4 group-hover:border-gold-light/60 sm:inset-4 sm:group-hover:inset-5" />

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-ivory sm:p-6">
                  <div>
                    <p className="flex items-center gap-2 text-[10px] tracking-[0.25em] text-gold-light uppercase">
                      <span aria-hidden="true" className="h-px w-4 bg-gold-light transition-all duration-700 group-hover:w-8" />
                      {String(i + 1).padStart(2, '0')}
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl leading-tight sm:text-3xl">{c.title}</h3>
                    <p className="mt-2 hidden max-h-0 overflow-hidden text-[13px] text-ivory/85 opacity-0 transition-all duration-700 ease-[var(--ease-luxe)] group-hover:max-h-12 group-hover:opacity-100 sm:block">
                      {c.subtitle}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-light/70 bg-[#1c1510]/30 backdrop-blur-sm transition-all duration-500 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-gradient-to-br group-hover:from-[#f0d6a4] group-hover:to-[#d4a35c] group-hover:text-espresso">
                    <ArrowUpRight size={16} strokeWidth={1.25} />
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
