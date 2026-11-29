import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import App from './App.jsx'
import { ToastProvider } from './components/Toast.jsx'
import './styles.css'
import { asset } from './lib/assets.js'

// Last safety net: if something unexpected breaks the whole app, show a message with a reload button.
class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash card">
        <h2>Something went wrong</h2>
        <p>Reload the page to try again.</p>
        <small>{String(this.state.error?.message || this.state.error)}</small>
        <button className="btn primary" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}

// The address bar always stays at the site address (no page names in the URL).
// The current page is remembered for this tab, so a refresh stays on the same page.
// Typing  site-address/#/admin  still opens the admin sign-in once, then the address is cleaned.
const DEEP_LINKS = { '/services': '/services', '/portfolio': '/portfolio', '/order': '/order', '/about': '/about', '/admin': '/admin' }
const isCrawler = /bot|crawl|spider|slurp|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|twitter|linkedin/i.test(navigator.userAgent)

const BASE = import.meta.env.BASE_URL // '/' on a domain, '/repository-name/' on GitHub Pages

function startPage() {
  const h = window.location.hash
  const folder = BASE.replace(/\/$/, '')
  let path = window.location.pathname
  if (folder && path.startsWith(folder)) path = path.slice(folder.length)
  path = path.replace(/\/+$/, '') || '/'
  const toClean = () => window.history.replaceState(window.history.state, '', BASE)
  // typing  .../#/admin  or  .../admin  opens the admin sign-in
  if (h === '#/admin' || h === '#admin' || path === '/admin') {
    toClean()
    return '/admin'
  }
  // shared links such as .../services open that page; search engines keep the full address
  if (DEEP_LINKS[path]) {
    if (!isCrawler) toClean()
    return DEEP_LINKS[path]
  }
  if (h) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  try {
    return sessionStorage.getItem('sg_path') || '/'
  } catch {
    return '/'
  }
}

// Weak phones, saved-data mode and slow connections get a lighter, calmer version of the site
try {
  const c = navigator.connection
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3) || (c && (c.saveData || /2g/.test(c.effectiveType || '')))
  if (weak) document.documentElement.classList.add('lite')
} catch {
  /* ignore */
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <div className="bg-fx" aria-hidden="true">
      <div className="bg-dots" />
      <div className="bg-fade" />
    </div>
    <Boundary>
      <MemoryRouter initialEntries={[startPage()]}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>
    </Boundary>
  </StrictMode>
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(asset('sw.js')).catch(() => {}))
}
