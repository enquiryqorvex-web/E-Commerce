import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import CatalogProvider from './context/CatalogProvider'
import AuthProvider from './context/AuthProvider'
import StoreProvider from './context/StoreProvider'
import BrandTransitionProvider from './components/brand/BrandTransitionProvider'
import IntroSplash from './components/brand/IntroSplash'
import migrateStorage from './utils/migrateStorage'
import App from './App'
import './index.css'

// Carry pre-rebrand browser data (bag, wishlist, session) over to AVENZA keys
migrateStorage()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* Honour the user's OS-level "reduce motion" preference everywhere */}
      <MotionConfig reducedMotion="user">
        <CatalogProvider>
          <AuthProvider>
            <StoreProvider>
              <BrandTransitionProvider>
                <App />
                <IntroSplash />
              </BrandTransitionProvider>
            </StoreProvider>
          </AuthProvider>
        </CatalogProvider>
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
)
