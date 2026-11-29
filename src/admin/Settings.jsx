import { useEffect, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { ArrowDown, ArrowUp, LogOut, Plus, Trash2 } from 'lucide-react'
import { db } from '../firebase.js'
import { DEFAULT_SETTINGS } from '../config.js'
import { useDocument } from '../hooks/useFirestore.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'
import { Field, PageHead, Skeleton, Spinner } from '../components/ui.jsx'
import Select from '../components/Select.jsx'
import HeadlineEditor from './HeadlineEditor.jsx'
import { ICON_NAMES } from '../lib/icons.js'
import { clamp } from '../lib/format.js'
import { emailError, phoneError, phoneInput } from '../lib/validate.js'
import { rsShort } from '../lib/pricing.js'

const TEXT = ['badge', 'intro', 'about', 'location', 'hours', 'phone', 'whatsapp', 'email', 'instagram', 'facebook', 'tiktok']

export default function Settings() {
  const { data, loading } = useDocument('settings', 'site')
  const { logout, user } = useAuth()
  const toast = useToast()
  const [f, setF] = useState(null)
  const [busy, setBusy] = useState(false)
  const [newId, setNewId] = useState('')
  const [tried, setTried] = useState(false)

  useEffect(() => {
    if (!loading && !f) {
      const merged = { ...DEFAULT_SETTINGS, ...(data || {}) }
      // An empty saved list would show nothing to edit, so start from the defaults
      if (!Array.isArray(merged.services) || merged.services.length === 0) merged.services = DEFAULT_SETTINGS.services
      if (!Array.isArray(merged.extras)) merged.extras = []
      setF(merged)
    }
  }, [loading, data, f])

  if (!f) return <Skeleton h={300} />

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const setSvc = (i, k, v) => setF((x) => ({ ...x, services: x.services.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }))
  const setExtra = (i, k, v) => setF((x) => ({ ...x, extras: x.extras.map((s, j) => (j === i ? { ...s, [k]: v } : s)) }))
  const money = (v) => v.replace(/[^\d]/g, '').slice(0, 9)
  const addService = () => {
    const id = `s${Date.now()}`
    setNewId(id)
    setF((x) => ({ ...x, services: [...x.services, { id, icon: 'Sparkles', title: '', desc: '', price: '', amount: 0 }] }))
  }
  const moveService = (i, d) =>
    setF((x) => {
      const list = [...x.services]
      const j = i + d
      if (j < 0 || j >= list.length) return x
      ;[list[i], list[j]] = [list[j], list[i]]
      return { ...x, services: list }
    })

  async function save() {
    setTried(true)
    if (phoneError(f.whatsapp, false) || phoneError(f.phone, false) || emailError(f.email)) return toast('Please fix the highlighted fields.', 'err')
    setBusy(true)
    try {
      const out = {}
      TEXT.forEach((k) => (out[k] = clamp(f[k], k === 'about' || k === 'intro' ? 800 : 200)))
      out.tagline = String(f.tagline || '').trim().slice(0, 220)
      out.rushPercent = Math.max(0, Math.min(200, Number(f.rushPercent) || 0))
      out.services = f.services
        .filter((s) => s.title.trim())
        .map((s) => ({ id: s.id, icon: s.icon, title: clamp(s.title, 60), desc: clamp(s.desc, 200), price: '', amount: Number(s.amount) || 0 }))
      out.extras = f.extras
        .filter((x) => x.title.trim())
        .map((x) => ({ id: x.id, title: clamp(x.title, 50), amount: Number(x.amount) || 0 }))
      await setDoc(doc(db, 'settings', 'site'), out, { merge: true })
      toast('Saved. Your website is updated.')
    } catch {
      toast('Could not save. Check your connection.', 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead title="Settings" sub="These details appear on your website." />

      <div className="stack settings-stack">
        <section className="card form">
          <h3>Home page</h3>
          <Field label="Small label above the headline" hint="Leave empty to hide it.">
            <input value={f.badge} onChange={set('badge')} maxLength={80} placeholder="Graphic design studio · Sri Lanka" />
          </Field>
          <Field label="Headline" plain>
            <HeadlineEditor value={f.tagline} onChange={(v) => setF((x) => ({ ...x, tagline: v }))} />
          </Field>
          <Field label="Short intro">
            <textarea value={f.intro} onChange={set('intro')} rows={3} maxLength={800} />
          </Field>
        </section>

        <section className="card form">
          <h3>Business</h3>
          <Field label="About us">
            <textarea value={f.about} onChange={set('about')} rows={5} maxLength={800} />
          </Field>
          <div className="two">
            <Field label="Location">
              <input value={f.location} onChange={set('location')} />
            </Field>
            <Field label="Working hours">
              <input value={f.hours} onChange={set('hours')} placeholder="e.g. Mon to Sat, 9 am to 6 pm" />
            </Field>
          </div>
        </section>

        <section className="card form">
          <h3>Contact</h3>
          <div className="two">
            <Field label="WhatsApp number" hint="Used for order messages." error={tried ? phoneError(f.whatsapp, false) : ''}>
              <input value={f.whatsapp} onChange={(e) => setF((x) => ({ ...x, whatsapp: phoneInput(e.target.value) }))} maxLength={13} inputMode="tel" placeholder="0771234567" />
            </Field>
            <Field label="Phone number" error={tried ? phoneError(f.phone, false) : ''}>
              <input value={f.phone} onChange={(e) => setF((x) => ({ ...x, phone: phoneInput(e.target.value) }))} maxLength={13} inputMode="tel" placeholder="0771234567" />
            </Field>
          </div>
          <Field label="Email" error={tried ? emailError(f.email) : ''}>
            <input value={f.email} onChange={set('email')} maxLength={120} inputMode="email" placeholder="name@example.com" />
          </Field>
          <div className="two">
            <Field label="Instagram link">
              <input value={f.instagram} onChange={set('instagram')} placeholder="https://instagram.com/..." inputMode="url" />
            </Field>
            <Field label="Facebook link">
              <input value={f.facebook} onChange={set('facebook')} placeholder="https://facebook.com/..." inputMode="url" />
            </Field>
          </div>
          <Field label="TikTok link">
            <input value={f.tiktok} onChange={set('tiktok')} placeholder="https://tiktok.com/@..." inputMode="url" />
          </Field>
        </section>

        <section className="card form">
          <div className="sec-head">
            <div>
              <h3>Services and prices</h3>
              <p className="muted">These appear on your Services page and in the order form. The price builds the customer's estimate and receipt.</p>
            </div>
            <button className="btn primary sm" onClick={addService}>
              <Plus size={15} /> Add service
            </button>
          </div>

          {f.services.length === 0 && <p className="svc-none">No services yet. Press "Add service" to create your first one.</p>}

          <div className="svc-list-edit">
            {f.services.map((s, i) => (
              <div key={s.id} className="svc-item">
                <div className="svc-item-head">
                  <span className="svc-idx">{i + 1}</span>
                  <strong>{s.title || 'New service'}</strong>
                  <div className="svc-item-actions">
                    <button className="mini" onClick={() => moveService(i, -1)} disabled={i === 0} aria-label="Move up">
                      <ArrowUp size={15} />
                    </button>
                    <button className="mini" onClick={() => moveService(i, 1)} disabled={i === f.services.length - 1} aria-label="Move down">
                      <ArrowDown size={15} />
                    </button>
                    <button className="mini danger" onClick={() => setF((x) => ({ ...x, services: x.services.filter((_, j) => j !== i) }))} aria-label="Remove service" title="Remove service">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="svc-item-grid">
                  <Field label="Service name">
                    <input value={s.title} onChange={(e) => setSvc(i, 'title', e.target.value)} placeholder="e.g. Flyer design" maxLength={60} autoFocus={s.id === newId} />
                  </Field>
                  <Field label="Price per design" hint={Number(s.amount) > 0 ? `Shown as "From ${rsShort(s.amount)}"` : 'No price set: shown as "Get a quote"'}>
                    <div className="money-input">
                      <span>Rs.</span>
                      <input value={s.amount ? String(s.amount) : ''} onChange={(e) => setSvc(i, 'amount', money(e.target.value))} inputMode="numeric" placeholder="0" />
                    </div>
                  </Field>
                  <Field label="Icon" plain>
                    <Select value={s.icon} onChange={(v) => setSvc(i, 'icon', v)} options={ICON_NAMES} ariaLabel="Icon" />
                  </Field>
                  <div className="wide">
                    <Field label="Short description">
                      <input value={s.desc} onChange={(e) => setSvc(i, 'desc', e.target.value)} placeholder="One line about this service" maxLength={200} />
                    </Field>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="btn ghost block-btn dashed" onClick={addService}>
            <Plus size={16} /> Add another service
          </button>
        </section>

        <section className="card form">
          <h3>Price generator options</h3>
          <Field label="Rush delivery surcharge (%)" hint="Added to the total when a customer picks rush delivery. Use 0 to hide the option.">
            <input value={f.rushPercent} onChange={(e) => setF((x) => ({ ...x, rushPercent: money(e.target.value) }))} inputMode="numeric" />
          </Field>
          <div className="field">
            <span>Optional extras</span>
            <small>Customers can add these to their order, for example source files or print-ready PDF.</small>
          </div>
          {f.extras.map((x, i) => (
            <div key={x.id} className="extra-edit">
              <input value={x.title} onChange={(e) => setExtra(i, 'title', e.target.value)} placeholder="Extra name" maxLength={50} aria-label="Extra name" />
              <div className="money-input">
                <span>Rs.</span>
                <input value={x.amount ? String(x.amount) : ''} onChange={(e) => setExtra(i, 'amount', money(e.target.value))} inputMode="numeric" placeholder="Price" aria-label="Extra price" />
              </div>
              <button className="icon-btn" onClick={() => setF((s) => ({ ...s, extras: s.extras.filter((_, j) => j !== i) }))} aria-label="Remove extra">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button className="btn ghost" onClick={() => setF((x) => ({ ...x, extras: [...x.extras, { id: `x${Date.now()}`, title: '', amount: 0 }] }))}>
            <Plus size={17} /> Add extra
          </button>
        </section>

        <section className="card account">
          <div>
            <strong>Signed in</strong>
            <small>{user?.email}</small>
          </div>
          <button className="btn ghost" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </section>

        <div className="save-bar">
          <span>Changes appear on your website straight away.</span>
          <button className="btn primary" onClick={save} disabled={busy}>
            {busy && <Spinner />} {busy ? 'Saving' : 'Save changes'}
          </button>
        </div>
      </div>
    </>
  )
}
