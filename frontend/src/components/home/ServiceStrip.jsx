import { motion } from 'framer-motion'
import { Gift, RotateCcw, ShieldCheck, Truck } from 'lucide-react'

const services = [
  { icon: Truck, title: 'Complimentary shipping', text: 'On every order over ₹10,000' },
  { icon: RotateCcw, title: '30-day returns', text: 'Free and effortless' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'Encrypted, verified payments' },
  { icon: Gift, title: 'Signature packaging', text: 'Every order, gift-ready' },
]

/** The AVENZA service promise — a quiet row beneath the hero. */
export default function ServiceStrip() {
  return (
    <section aria-label="Our service" className="container-luxe pt-5 lg:pt-7">
      <ul className="lux-card grid grid-cols-2 lg:grid-cols-4">
        {services.map(({ icon: Icon, title, text }, i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={`group flex flex-col items-center gap-3 px-3 py-7 text-center sm:flex-row sm:text-left lg:justify-center lg:py-8 ${
              i % 2 === 0 ? 'border-r border-[#f1e8da]' : 'lg:border-r'
            } ${i < 2 ? 'border-b border-[#f1e8da] lg:border-b-0' : ''} ${i === 3 ? 'lg:border-r-0' : ''} lg:border-[#f1e8da]`}
          >
            <span className="lux-icon h-11 w-11 transition-[transform,box-shadow] duration-500 group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_18px_-8px_rgb(212_163_92/0.9)]">
              <Icon size={18} strokeWidth={1.25} />
            </span>
            <span>
              <span className="block text-[11px] font-medium tracking-[0.18em] uppercase">{title}</span>
              <span className="mt-1 block text-[13px] text-stone">{text}</span>
            </span>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
