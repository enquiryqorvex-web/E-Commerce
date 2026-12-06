import { motion } from 'framer-motion'

/** Infinite scrolling editorial ticker. */
export default function Marquee({ items }) {
  const row = [...items, ...items]
  return (
    <div className="container-luxe" aria-hidden="true">
      <div className="overflow-hidden rounded-full border border-[#eadfcd] bg-white/60 py-5 shadow-[0_18px_44px_-32px_rgb(80_55_25/0.5)] backdrop-blur-sm">
      <motion.div
        className="flex w-max gap-12 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
      >
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-12 font-display text-3xl italic sm:text-4xl">
            <span className={i % 2 ? 'text-gold-foil pr-[0.06em]' : ''}>{item}</span>
            <span className="text-base not-italic text-[#d4a35c]">✦</span>
          </span>
        ))}
      </motion.div>
      </div>
    </div>
  )
}
