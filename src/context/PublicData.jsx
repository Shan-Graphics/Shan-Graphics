import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useCollection, useDocument } from '../hooks/useFirestore.js'
import { DEFAULT_SETTINGS } from '../config.js'

const Ctx = createContext({ settings: DEFAULT_SETTINGS, works: [], worksLoading: true, ready: true, hasMore: false, loadMore: () => {} })

export const useSettings = () => useContext(Ctx).settings
export const useSiteReady = () => useContext(Ctx).ready
export const useWorks = () => {
  const c = useContext(Ctx)
  return { works: c.works, loading: c.worksLoading, hasMore: c.hasMore, loadMore: c.loadMore }
}

const PAGE = 24
const CACHE_KEY = 'sg_site_v1'
const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
  } catch {
    return null
  }
}

// Loaded once for the whole public site, so changing pages never re-downloads anything.
// The page waits (a moment) for your saved settings, so the built-in defaults never flash on screen.
export function PublicDataProvider({ children }) {
  const { data, loading } = useDocument('settings', 'site')
  const [count, setCount] = useState(PAGE)
  const { items: works, loading: worksLoading } = useCollection('works', 'order', 'asc', count)
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 3000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loading && data) {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(data))
      } catch {
        /* private mode: ignore */
      }
    }
  }, [loading, data])

  const ready = !loading || timedOut
  const value = useMemo(() => {
    const settings = { ...DEFAULT_SETTINGS, ...(data || readCache() || {}) }
    if (!Array.isArray(settings.services) || settings.services.length === 0) settings.services = DEFAULT_SETTINGS.services
    if (!Array.isArray(settings.extras)) settings.extras = []
    return { settings, works, worksLoading, ready, hasMore: works.length >= count, loadMore: () => setCount((c) => c + PAGE) }
  }, [data, works, worksLoading, ready, count])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
