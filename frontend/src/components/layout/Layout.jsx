import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import AnnouncementBar from './AnnouncementBar'
import Navbar from './Navbar'
import Footer from './Footer'
import Toast from '../ui/Toast'
import ScrollToTop from '../../utils/ScrollToTop'

export default function Layout() {
  const { pathname } = useLocation()
  return (
    <div className="lux-canvas flex min-h-screen flex-col">
      <ScrollToTop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <Navbar />
      <main id="main" className="flex-1">
        {/* Fade each page in on navigation (keyed by path, not query string). Opacity only:
            a transform here would break position:fixed overlays inside pages. */}
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <Toast />
    </div>
  )
}
