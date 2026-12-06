import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Heart, ShoppingBag, User, X } from 'lucide-react'
import Logo, { Monogram } from '../ui/Logo'
import { unsplash } from '../../data/images'
import SocialIcons from '../ui/SocialIcons'
import { mainNav } from '../../data/site'
import { useAuth } from '../../context/auth-context'
import useLockBodyScroll from '../../utils/useLockBodyScroll'

const ease = [0.22, 1, 0.36, 1]

export default function MobileMenu({ open, onClose }) {
  const [expanded, setExpanded] = useState(null)
  const { user, isAuthenticated } = useAuth()
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.div
            className="absolute inset-0 bg-[#1c1510]/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="absolute inset-y-0 left-0 flex w-full max-w-sm flex-col overflow-hidden border-r border-white/80 bg-[#f7f1e7] bg-[radial-gradient(70%_40%_at_100%_0%,rgb(232_205_160/0.45),transparent_70%),radial-gradient(60%_40%_at_0%_100%,rgb(232_214_186/0.5),transparent_70%)] shadow-[30px_0_60px_-30px_rgb(30_24_20/0.5)] sm:rounded-r-[28px]"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.5, ease }}
          >
            <div className="relative flex h-16 items-center justify-between border-b border-[#eadfcd] px-5">
              <Logo onClick={onClose} variant="full" size="sm" />
              <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 rounded-full p-2 transition-colors hover:bg-[#1c1510] hover:text-gold-light">
                <X size={22} strokeWidth={1.25} />
              </button>
            </div>

            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-20 text-gold/[0.09]">
              <Monogram size={320} framed={false} />
            </div>
            <nav aria-label="Mobile" className="relative flex-1 overflow-y-auto px-5 py-6">
              {isAuthenticated && (
                <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5, ease }} className="mb-2 flex items-center gap-3 font-display text-lg italic text-gold-deep">
                  <span aria-hidden="true" className="gold-rule" />
                  Hello, {user.name.split(' ')[0]}
                </motion.p>
              )}
              <ul>
                {mainNav.map((item, i) => {
                  const isOpen = expanded === item.label
                  return (
                    <motion.li
                      key={item.label}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.05, duration: 0.5, ease }}
                      className="border-b border-[#eadfcd]"
                    >
                      {item.mega ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : item.label)}
                            aria-expanded={isOpen}
                            className={`flex w-full items-center justify-between py-5 font-display text-3xl transition-colors ${isOpen ? 'text-gold-deep' : 'hover:text-gold-deep'}`}
                          >
                            {item.label}
                            <ChevronDown
                              size={20}
                              strokeWidth={1.25}
                              className={`transition-transform duration-300 ${isOpen ? 'rotate-180 text-gold-deep' : 'text-gold'}`}
                            />
                          </button>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.35, ease }}
                                className="overflow-hidden"
                              >
                                <Link to={item.to} onClick={onClose} className="group relative mb-5 block aspect-[16/9] overflow-hidden rounded-[18px] bg-sand shadow-[0_18px_40px_-26px_rgb(30_24_20/0.7)]">
                                  <img src={unsplash(item.mega.image, 700, 394)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                  <div className="absolute inset-0 bg-gradient-to-t from-[#1c1510]/85 to-transparent" />
                                  <div aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[13px] border border-gold-light/40" />
                                  <span className="absolute bottom-3 left-4 text-ivory">
                                    <span className="block font-display text-xl">{item.mega.imageLabel}</span>
                                    <span className="eyebrow mt-1 block text-[10px] text-gold-light">Shop all {item.label}</span>
                                  </span>
                                </Link>
                                {item.mega.columns.map((col) => (
                                  <div key={col.title} className="pb-5">
                                    <p className="eyebrow mb-3 text-[10px] text-gold-deep">{col.title}</p>
                                    <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                                      {col.links.map((link, li) => (
                                        <motion.li key={link.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + li * 0.04, duration: 0.4, ease }}>
                                          <Link to={link.to} onClick={onClose} className="flex items-baseline gap-2 text-[14px] text-stone transition-colors hover:text-ink">
                                            <span className="text-[9px] text-gold-deep tabular-nums">{String(li + 1).padStart(2, '0')}</span>
                                            {link.label}
                                          </Link>
                                        </motion.li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </>
                      ) : (
                        <Link
                          to={item.to}
                          onClick={onClose}
                          className={`block py-5 font-display text-3xl transition-colors ${item.accent ? 'text-sale' : 'hover:text-gold-deep'}`}
                        >
                          {item.label}
                        </Link>
                      )}
                    </motion.li>
                  )
                })}
              </ul>

              <ul className="lux-card mt-8 space-y-4 p-5 text-[12px] tracking-[0.2em] uppercase">
                <li>
                  {isAuthenticated ? (
                    <Link to={user.role === 'admin' ? '/admin/dashboard' : '/account'} onClick={onClose} className="flex items-center gap-3 transition-colors hover:text-gold-deep">
                      <span className="lux-icon h-8 w-8"><User size={15} strokeWidth={1.5} /></span> {user.name.split(' ')[0]} · My account
                    </Link>
                  ) : (
                    <Link to="/login" onClick={onClose} className="flex items-center gap-3 transition-colors hover:text-gold-deep">
                      <span className="lux-icon h-8 w-8"><User size={15} strokeWidth={1.5} /></span> Login / Register
                    </Link>
                  )}
                </li>
                <li>
                  <Link to="/wishlist" onClick={onClose} className="flex items-center gap-3 transition-colors hover:text-gold-deep">
                    <span className="lux-icon h-8 w-8"><Heart size={15} strokeWidth={1.5} /></span> Wishlist
                  </Link>
                </li>
                <li>
                  <Link to="/bag" onClick={onClose} className="flex items-center gap-3 transition-colors hover:text-gold-deep">
                    <span className="lux-icon h-8 w-8"><ShoppingBag size={15} strokeWidth={1.5} /></span> Shopping Bag
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="relative overflow-hidden bg-[#1c1510] bg-[radial-gradient(80%_120%_at_100%_0%,rgb(176_141_87/0.35),transparent_70%)] px-5 py-6 text-ivory sm:rounded-br-[28px]">
              <SocialIcons />
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
