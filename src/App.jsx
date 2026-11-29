import { lazy, Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { Home as HomeIcon, LayoutGrid, Sparkles, ShoppingBag, User, Mail, Phone, MessageCircle } from 'lucide-react'
import { PublicDataProvider, useSettings, useSiteReady } from './context/PublicData.jsx'
import { initHistory, pushRoute, replaceRoute, setNavigate } from './lib/history.js'
import TabBar from './components/TabBar.jsx'
import RouteBoundary from './components/RouteBoundary.jsx'
import ScrollTop from './components/ScrollTop.jsx'
import Seo from './components/Seo.jsx'
import Home from './pages/Home.jsx'
import { telLink, waLink } from './lib/format.js'
import { asset } from './lib/assets.js'

const Admin = lazy(() => import('./admin/AdminApp.jsx'))
const Portfolio = lazy(() => import('./pages/Portfolio.jsx'))
const Services = lazy(() => import('./pages/Services.jsx'))
const Order = lazy(() => import('./pages/Order.jsx'))
const About = lazy(() => import('./pages/About.jsx'))

const NAV = [
  { to: '/', label: 'Home', Icon: HomeIcon, end: true },
  { to: '/portfolio', label: 'Work', Icon: LayoutGrid },
  { to: '/services', label: 'Services', Icon: Sparkles },
  { to: '/order', label: 'Order', Icon: ShoppingBag },
  { to: '/about', label: 'About', Icon: User },
]

function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container">
        <div className="bar">
          <Link to="/" className="brand">
            <img src={asset('logo.png')} alt="" width="30" height="30" />
            <span>Shan Graphics</span>
          </Link>
          <nav className="top-links" aria-label="Main">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end}>
                {label}
              </NavLink>
            ))}
          </nav>
          <Link to="/order" className="btn primary sm top-cta">
            Order now
          </Link>
        </div>
      </div>
    </header>
  )
}

function SiteFooter() {
  const s = useSettings()
  const wa = waLink(s.whatsapp, 'Hi Shan Graphics')
  return (
    <footer className="site-footer">
      <div className="container foot-grid">
        <div>
          <Link to="/" className="brand">
            <img src={asset('logo.png')} alt="" width="32" height="32" />
            <span>Shan Graphics</span>
          </Link>
          <p>{s.intro}</p>
        </div>
        <div className="foot-links">
          <strong>Explore</strong>
          {NAV.map(({ to, label }) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </div>
        <div className="foot-links">
          <strong>Contact</strong>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={15} /> WhatsApp
            </a>
          )}
          {s.phone && (
            <a href={telLink(s.phone)}>
              <Phone size={15} /> {s.phone}
            </a>
          )}
          {s.email && (
            <a href={`mailto:${s.email}`}>
              <Mail size={15} /> {s.email}
            </a>
          )}
          {!wa && !s.phone && !s.email && <Link to="/order">Send an order request</Link>}
        </div>
      </div>
      <div className="container foot-base">© {new Date().getFullYear()} Shan Graphics. All rights reserved.</div>
    </footer>
  )
}

function HeroSkeleton() {
  return (
    <div className="container sk-hero" aria-hidden="true">
      <span className="skeleton sk-pill" />
      <span className="skeleton sk-line big" />
      <span className="skeleton sk-line big short" />
      <span className="skeleton sk-line" />
      <span className="skeleton sk-line short" />
    </div>
  )
}

function HistorySync() {
  const loc = useLocation()
  const type = useNavigationType()
  const navigate = useNavigate()
  const first = useRef(true)
  useEffect(() => {
    setNavigate(navigate)
  }, [navigate])
  useEffect(() => {
    const url = window.location.pathname + window.location.search
    if (first.current) {
      first.current = false
      initHistory(url)
      return
    }
    if (type === 'PUSH') pushRoute(url)
    else if (type === 'REPLACE') replaceRoute(url)
    // POP comes from the Back button, which has already moved the browser
  }, [loc.key])
  return null
}

function PublicInner() {
  const loc = useLocation()
  const ready = useSiteReady()
  return (
    <>
      <ScrollTop />
      <Seo />
      <SiteHeader />
      <main className="page" key={ready ? loc.pathname : 'loading'}>
        {ready ? (
          <RouteBoundary>
            <Suspense fallback={<HeroSkeleton />}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/services" element={<Services />} />
              <Route path="/order" element={<Order />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<Home />} />
            </Routes>
            </Suspense>
          </RouteBoundary>
        ) : (
          <HeroSkeleton />
        )}
      </main>
      {ready && <SiteFooter />}
      <TabBar items={NAV} />
    </>
  )
}

function PublicApp() {
  return (
    <PublicDataProvider>
      <PublicInner />
    </PublicDataProvider>
  )
}

export default function App() {
  const loc = useLocation()
  const navigate = useNavigate()
  // Typing  site-address/#/admin  while already on the site opens the admin sign-in too.
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash
      if (!h) return
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
      if (h === '#/admin' || h === '#admin') navigate('/admin')
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [navigate])
  useEffect(() => {
    try {
      sessionStorage.setItem('sg_path', loc.pathname + loc.search)
    } catch {
      /* private mode: ignore */
    }
  }, [loc.pathname, loc.search])
  const shell = <HistorySync />
  if (loc.pathname.startsWith('/admin'))
    return (
      <>
      {shell}
      <Suspense
        fallback={
          <div className="splash">
            <img src={asset('logo.png')} alt="" />
          </div>
        }
      >
        <Admin />
      </Suspense>
      </>
    )
  return (
    <>
      {shell}
      <PublicApp />
    </>
  )
}
