import { Link } from 'react-router-dom'
import { ArrowRight, Check, MessageCircle } from 'lucide-react'
import { useSettings } from '../context/PublicData.jsx'
import { getIcon } from '../lib/icons.js'
import { rsShort } from '../lib/pricing.js'
import { waLink } from '../lib/format.js'

function spot(e) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

export default function Services() {
  const s = useSettings()
  const wa = waLink(s.whatsapp, 'Hi Shan Graphics, I have a question about your services.')
  return (
    <div className="container inner svc2">
      <header className="svc2-head">
        <span className="pill">
          <i /> Services
        </span>
        <h1>Pick a service. See the price.</h1>
        <p>Choose what you need and order in a minute. Your price estimate appears straight away.</p>
      </header>

      <div className="svc2-grid">
        {s.services.map((sv, i) => {
          const Icon = getIcon(sv.icon)
          const amount = Number(sv.amount) || 0
          return (
            <Link key={sv.id} to={`/order?service=${encodeURIComponent(sv.title)}`} className={`svc2-card ${i === 0 ? 'feature' : ''}`} onMouseMove={spot}>
              <span className="svc2-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="svc2-icon">
                <Icon size={28} />
              </span>
              <h3>{sv.title}</h3>
              <p>{sv.desc}</p>
              <div className="svc2-foot">
                <span className="svc2-price">
                  <small>{amount > 0 ? 'Starting from' : 'Price'}</small>
                  <strong>{amount > 0 ? rsShort(amount) : 'On request'}</strong>
                </span>
                <span className="svc2-cta">
                  Order now <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      <section className="svc2-about">
        <div>
          <span className="pill">
            <i /> What we do
          </span>
          <h2>Design services, made simple.</h2>
          <p>Pick a service, see your price straight away, and send your request in a minute.</p>
        </div>
        <ul className="svc-points">
          <li>
            <Check size={16} /> Instant price estimate
          </li>
          <li>
            <Check size={16} /> Final files ready to print or post
          </li>
          <li>
            <Check size={16} /> Quick replies on WhatsApp or phone
          </li>
        </ul>
        <div className="svc2-actions">
          <Link to="/order" className="btn primary lg">
            Start an order <ArrowRight size={16} />
          </Link>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn ghost lg">
              <MessageCircle size={17} /> Ask a question
            </a>
          )}
        </div>
      </section>
    </div>
  )
}
