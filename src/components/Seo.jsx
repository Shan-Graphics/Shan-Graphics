import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '../context/PublicData.jsx'
import { normalizePhone } from '../lib/validate.js'

const SITE = import.meta.env.VITE_SITE_URL.replace(/\/$/, '') // the web address of this build, without the final slash
const NAME = 'Shan Graphics'

const DESCRIPTIONS = {
  '/': 'Shan Graphics is a graphic design studio in Sri Lanka. Flyers, posters, social media designs and more. See our work and order online.',
  '/services': 'Flyer, poster and social media design services from Shan Graphics in Sri Lanka. See prices and order online.',
  '/portfolio': 'See recent flyer, poster and social media designs by Shan Graphics, a graphic design studio in Sri Lanka.',
  '/order': 'Order a design from Shan Graphics. Choose a service, see your price and send your request online.',
  '/about': 'About Shan Graphics, a graphic design studio in Sri Lanka. Contact us on WhatsApp, phone or email.',
}

function tag(selector, make) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = make()
    document.head.appendChild(el)
  }
  return el
}
const setMeta = (attr, key, value) => {
  const el = tag(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement('meta')
    m.setAttribute(attr, key)
    return m
  })
  el.setAttribute('content', value)
}
const intl = (raw) => {
  const n = normalizePhone(raw)
  return n.length === 10 ? `+94${n.slice(1)}` : ''
}

// Keeps the search-engine details in step with the page that is open and with your Settings.
// The browser tab always shows only "Shan Graphics".
export default function Seo() {
  const { pathname } = useLocation()
  const s = useSettings()

  useEffect(() => {
    document.title = NAME
    // Only the website's own address is indexed. A test or preview address is hidden from search engines.
    const own = window.location.hostname === new URL(SITE).hostname
    setMeta('name', 'robots', own ? 'index, follow, max-image-preview:large' : 'noindex, nofollow')
    const path = pathname === '/' || !DESCRIPTIONS[pathname] ? '/' : pathname
    const url = `${SITE}${path === '/' ? '/' : path}`
    const desc = DESCRIPTIONS[path]
    setMeta('name', 'description', desc)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:url', url)
    tag('link[rel="canonical"]', () => {
      const l = document.createElement('link')
      l.rel = 'canonical'
      return l
    }).setAttribute('href', url)
  }, [pathname])

  useEffect(() => {
    const phone = intl(s.phone) || intl(s.whatsapp)
    const data = {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      '@id': `${SITE}/#business`,
      name: NAME,
      url: `${SITE}/`,
      logo: `${SITE}/logo.png`,
      image: `${SITE}/og-image.png`,
      description: DESCRIPTIONS['/'],
      areaServed: { '@type': 'Country', name: 'Sri Lanka' },
      address: { '@type': 'PostalAddress', addressCountry: 'LK' },
      ...(phone ? { telephone: phone } : {}),
      ...(s.email ? { email: s.email } : {}),
      sameAs: [s.facebook, s.instagram, s.tiktok].filter((u) => /^https?:\/\//.test(u || '')),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Design services',
        itemListElement: s.services.map((sv) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: sv.title, description: sv.desc },
          ...(Number(sv.amount) > 0 ? { price: Number(sv.amount), priceCurrency: 'LKR' } : {}),
        })),
      },
    }
    const el = tag('script#ld-business', () => {
      const e = document.createElement('script')
      e.id = 'ld-business'
      e.type = 'application/ld+json'
      return e
    })
    el.textContent = JSON.stringify(data)
  }, [s])

  return null
}
