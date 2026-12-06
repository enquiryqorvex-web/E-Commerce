import { createContext, useContext } from 'react'

export const CatalogContext = createContext(null)

/**
 * { status: 'loading' | 'ready', source: 'api' | 'sample', refresh(), ...catalog selectors }
 */
export const useCatalog = () => {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>')
  return ctx
}
