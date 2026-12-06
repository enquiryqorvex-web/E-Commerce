import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Reveal from './Reveal'

/** Editorial section header: eyebrow, serif title and optional "view all" link. */
export default function SectionHeading({ eyebrow, title, description, linkTo, linkLabel = 'View all', align = 'left' }) {
  const centered = align === 'center'
  return (
    <Reveal
      className={`mb-10 flex flex-col gap-6 md:mb-14 ${
        centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'
      }`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-xl'}>
        {eyebrow && (
          <p className={`eyebrow mb-4 flex items-center gap-3 text-gold-deep ${centered ? 'justify-center' : ''}`}>
            <span aria-hidden="true" className="gold-rule" />
            {eyebrow}
            {centered && <span aria-hidden="true" className="gold-rule rotate-180" />}
          </p>
        )}
        <h2 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">{title}</h2>
        {description && <p className="mt-4 text-[15px] leading-relaxed text-stone">{description}</p>}
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="group inline-flex shrink-0 items-center gap-3 rounded-full border border-[#e3d3b8] bg-white/70 px-5 py-2.5 text-[11px] font-semibold tracking-[0.2em] uppercase shadow-[0_10px_24px_-18px_rgb(80_55_25/0.6)] backdrop-blur transition-colors hover:border-[#1c1510] hover:bg-[#1c1510] hover:text-gold-light"
        >
          <span>{linkLabel}</span>
          <ArrowRight
            size={14}
            strokeWidth={1.5}
            className="transition-transform duration-500 group-hover:translate-x-1"
          />
        </Link>
      )}
    </Reveal>
  )
}
