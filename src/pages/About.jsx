import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useSettings } from '../context/PublicData.jsx'
import { Facebook, Instagram, TikTok } from '../components/BrandIcons.jsx'
import { getIcon } from '../lib/icons.js'
import { telLink, waLink } from '../lib/format.js'
import { asset } from '../lib/assets.js'

export default function About() {
  const s = useSettings()
  const nav = useNavigate()
  const taps = useRef({ n: 0, t: 0 })

  // Tap the logo 5 times quickly to open the admin sign-in. There is no public link to it.
  function logoTap() {
    const now = Date.now()
    taps.current = { n: now - taps.current.t < 1500 ? taps.current.n + 1 : 1, t: now }
    if (taps.current.n >= 5) {
      taps.current.n = 0
      nav('/admin')
    }
  }

  const wa = waLink(s.whatsapp, 'Hi Shan Graphics')
  const contacts = [
    wa && { href: wa, Icon: MessageCircle, label: 'WhatsApp', sub: s.whatsapp, ext: true },
    s.phone && { href: telLink(s.phone), Icon: Phone, label: 'Call us', sub: s.phone },
    s.email && { href: `mailto:${s.email}`, Icon: Mail, label: 'Email', sub: s.email },
  ].filter(Boolean)
  const socials = [
    s.instagram && { href: s.instagram, Icon: Instagram, label: 'Instagram' },
    s.facebook && { href: s.facebook, Icon: Facebook, label: 'Facebook' },
    s.tiktok && { href: s.tiktok, Icon: TikTok, label: 'TikTok' },
  ].filter(Boolean)

  return (
    <div className="container inner ab">
      <section className="ab-profile">
        <div className="ab-band" aria-hidden="true" />
        <img src={asset('logo.png')} alt="Shan Graphics logo" className="ab-logo" onClick={logoTap} draggable="false" />
        <div className="ab-body">
          <h1>Hi, we are Shan Graphics.</h1>
          {s.badge && <p className="ab-sub">{s.badge}</p>}
          <p className="ab-text">{s.about}</p>
          {(s.location || s.hours) && (
            <ul className="ab-meta">
              {s.location && (
                <li>
                  <MapPin size={15} /> {s.location}
                </li>
              )}
              {s.hours && (
                <li>
                  <Clock size={15} /> {s.hours}
                </li>
              )}
            </ul>
          )}
          <div className="ab-actions">
            <Link to="/order" className="btn primary">
              Place an order
            </Link>
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn ghost">
                <MessageCircle size={16} /> WhatsApp
              </a>
            ) : (
              <Link to="/services" className="btn ghost">
                View services
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="ab-side">
        <section>
          <h2>What we do</h2>
          <div className="ab-svc">
            {s.services.map((sv) => {
              const Icon = getIcon(sv.icon)
              return (
                <Link key={sv.id} to={`/order?service=${encodeURIComponent(sv.title)}`}>
                  <Icon size={18} /> {sv.title}
                </Link>
              )
            })}
          </div>
        </section>

        <section>
          <h2>Get in touch</h2>
          <div className="ab-contacts">
            {contacts.map(({ href, Icon, label, sub, ext }) => (
              <a key={label} className="ab-contact" href={href} target={ext ? '_blank' : undefined} rel="noopener noreferrer">
                <span className="icon-box">
                  <Icon size={19} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <small>{sub}</small>
                </span>
                <ArrowUpRight size={18} />
              </a>
            ))}
            {contacts.length === 0 && (
              <Link to="/order" className="ab-contact">
                <span className="icon-box">
                  <MessageCircle size={19} />
                </span>
                <span>
                  <strong>Send an order request</strong>
                  <small>Use the order form and we will reply.</small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            )}
          </div>
          {socials.length > 0 && (
            <div className="ab-socials">
              {socials.map(({ href, Icon, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="ab-social">
                  <Icon width={16} height={16} /> {label}
                </a>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
