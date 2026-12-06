import { Link } from 'react-router-dom'
import { CreditCard, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import SocialIcons from '../ui/SocialIcons'
import { Monogram, Wordmark } from '../ui/Logo'
import { footerColumns, legalLinks } from '../../data/site'

const services = [
  { icon: Truck, title: 'Complimentary Shipping', text: 'On all orders over ₹10,000' },
  { icon: RotateCcw, title: 'Free Returns', text: 'Within 30 days of delivery' },
  { icon: ShieldCheck, title: 'Secure Checkout', text: 'Encrypted & protected' },
  { icon: CreditCard, title: 'Flexible Payment', text: 'Pay in 4 interest-free' },
]

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="px-2 pt-6 sm:px-4 lg:px-6">
      <div className="relative overflow-hidden rounded-t-[36px] bg-[#1c1510] text-ivory shadow-[0_-24px_60px_-40px_rgb(30_24_20/0.7)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_85%_0%,rgb(150_105_55/0.45),transparent_70%),radial-gradient(50%_40%_at_0%_100%,rgb(212_163_92/0.16),transparent_70%)]" />
      <svg aria-hidden="true" viewBox="0 0 1200 600" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-35">
        <defs>
          <linearGradient id="footer-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#d4a35c" stopOpacity="0" />
            <stop offset="0.5" stopColor="#f0d6a4" />
            <stop offset="1" stopColor="#d4a35c" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path d="M0 420 C 260 300, 520 520, 820 330 S 1120 160, 1200 210" fill="none" stroke="url(#footer-line)" strokeWidth="1" />
        <path d="M0 460 C 280 350, 540 560, 840 370 S 1130 210, 1200 250" fill="none" stroke="url(#footer-line)" strokeWidth="0.6" />
      </svg>
      <div aria-hidden="true" className="grain absolute inset-0" />
      <div aria-hidden="true" className="relative mx-auto h-px w-2/3 bg-gradient-to-r from-transparent via-[#d4a35c]/70 to-transparent" />
      {/* Service promises */}
      <div className="relative border-b border-ivory/10">
        <ul className="container-luxe grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4 lg:py-12">
          {services.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col items-center gap-3 px-2 text-center lg:flex-row lg:items-start lg:text-left">
              <span className="lux-icon h-11 w-11 shadow-[0_8px_20px_-10px_rgb(212_163_92/0.8)]"><Icon size={19} strokeWidth={1.4} /></span>
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase">{title}</p>
                <p className="mt-1 text-[13px] text-ivory/55">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="container-luxe relative grid gap-12 py-16 lg:grid-cols-12 lg:py-20">
        {/* Brand */}
        <div className="lg:col-span-4">
          <Link to="/" aria-label="AVENZA — home" className="inline-flex items-center gap-4">
            <Monogram size={44} />
            <Wordmark className="text-3xl" />
          </Link>
          <p className="lux-gold-text mt-5 font-display text-xl italic">Style Beyond Trends.</p>
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-ivory/60">
            Modern wardrobes for women and men. Designed with intention, crafted to last, and made to be
            worn every day.
          </p>
          <SocialIcons className="mt-8" />
        </div>

        {/* Link columns */}
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
          {footerColumns.map((col) => (
            <div key={col.title}>
              <p className="eyebrow mb-6 text-gold-light">{col.title}</p>
              <ul className="space-y-3.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="link-underline text-[14px] text-ivory/70 transition-colors hover:text-gold-light"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Giant wordmark */}
      <div aria-hidden="true" className="relative overflow-hidden">
        <p className="container-luxe translate-y-[18%] text-center font-display text-[24vw] leading-none tracking-[0.12em] text-gold/[0.07] select-none lg:text-[19vw]">
          AVENZA
        </p>
      </div>

      <div className="relative border-t border-ivory/10">
        <div className="container-luxe flex flex-col items-center justify-between gap-4 py-6 text-[12px] text-ivory/50 sm:flex-row">
          <p>© {YEAR} AVENZA. All rights reserved.</p>
          <ul className="flex flex-wrap items-center justify-center gap-6">
            {legalLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="transition-colors hover:text-gold-light">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>India (INR ₹)</li>
          </ul>
        </div>
      </div>
      </div>
    </footer>
  )
}
