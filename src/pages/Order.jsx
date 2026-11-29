import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Download, MessageCircle, Minus, Plus, Printer, RotateCcw, Send } from 'lucide-react'
import { db } from '../firebase.js'
import { useSettings } from '../context/PublicData.jsx'
import { useToast } from '../components/Toast.jsx'
import { Field, PageHead, Spinner } from '../components/ui.jsx'
import Select from '../components/Select.jsx'
import DatePicker from '../components/DatePicker.jsx'
import Receipt, { downloadBlob, receiptBlob, receiptRows, saveReceiptImage } from '../components/Receipt.jsx'
import { receiptDataFromOrder } from '../lib/receipt.js'
import { useTween } from '../hooks/useCountUp.js'
import { quote, rsShort } from '../lib/pricing.js'
import { clamp, digits, waLink } from '../lib/format.js'
import { emailError, normalizePhone, phoneError, phoneInput } from '../lib/validate.js'

const EMPTY = { name: '', phone: '', email: '', service: '', deadline: '', details: '', website: '' }

export default function Order() {
  const s = useSettings()
  const toast = useToast()
  const [params] = useSearchParams()
  const options = useMemo(() => [...s.services.map((x) => x.title), 'Something else'], [s.services])
  const [form, setForm] = useState({ ...EMPTY, service: params.get('service') || '' })
  const [qty, setQty] = useState(1)
  const [rush, setRush] = useState(false)
  const [extras, setExtras] = useState([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const [tried, setTried] = useState({})

  // After sending, jump to the top so the receipt printing is on screen
  useEffect(() => {
    if (done) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [done])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const errs = {
    name: form.name.trim().length >= 2 ? '' : 'Enter your name.',
    phone: phoneError(form.phone),
    email: emailError(form.email),
  }
  const shown = (k) => (tried[k] || tried.all ? errs[k] : '')
  const q = quote({ settings: s, service: form.service, qty, rush, extras })
  const shownTotal = useTween(q.total)
  const rushPct = Number(s.rushPercent) || 0

  async function submit(e) {
    e.preventDefault()
    if (form.website) return // hidden field: only bots fill it in
    setTried({ all: true })
    const name = clamp(form.name, 80)
    const phone = normalizePhone(form.phone)
    const details = clamp(form.details, 1800)
    const service = clamp(form.service, 80)
    if (errs.name || errs.phone || errs.email) return toast('Please fix the highlighted fields.', 'err')
    if (!service) return toast('Please choose a service.', 'err')

    const extraTitles = q.extraList.map((x) => x.title)
    const ref = doc(collection(db, 'orders'))
    const now = new Date()
    const no = `SG-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${ref.id.slice(0, 4).toUpperCase()}`
    const data = { name, phone, service, status: 'new', paid: false, source: 'website', createdAt: serverTimestamp(), quantity: q.qty, rush: !!rush && q.rushPct > 0 }
    if (clamp(form.email, 120)) data.email = clamp(form.email, 120).toLowerCase()
    if (form.deadline) data.deadline = form.deadline
    if (details) data.details = details
    if (extraTitles.length) data.extras = extraTitles
    if (q.hasPrice) data.estimate = q.total
    // A copy of the receipt is saved with the order, so you can see it in the admin panel
    data.receipt = {
      no,
      unit: q.unit,
      base: q.base,
      rushPct: q.rushPct,
      rushAmt: q.rushAmt,
      total: q.total,
      extras: q.extraList.map((x) => ({ title: x.title, amount: Number(x.amount) })),
    }

    setBusy(true)
    try {
      try {
        await setDoc(ref, data)
      } catch (err) {
        if (err?.code !== 'permission-denied') throw err
        // Older security rules: send the same request in the older format so it still arrives
        const note = `[Order ${no}. Qty ${q.qty}${data.rush ? ', rush' : ''}${extraTitles.length ? `, extras: ${extraTitles.join(', ')}` : ''}${q.hasPrice ? `, estimate ${rsShort(q.total)}` : ''}]`
        const legacy = { ...data, details: `${details || '(no details)'}\n${note}` }
        ;['quantity', 'rush', 'extras', 'estimate', 'receipt'].forEach((k) => delete legacy[k])
        await setDoc(ref, legacy)
      }
      setDone(receiptDataFromOrder({ ...data, id: ref.id, createdAt: now }))
    } catch {
      toast('Could not send your request. Check your connection and try again.', 'err')
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    setDone(null)
    setForm(EMPTY)
    setQty(1)
    setRush(false)
    setExtras([])
  }

  if (done) {
    const rows = receiptRows(done, s)
    const msg = `Hi Shan Graphics, I just placed order ${done.no} for ${done.service}${done.hasPrice ? ` (estimate ${rsShort(done.total)})` : ''}. My name is ${done.name}.`

    // Sends the receipt picture through the phone's share menu. If the device cannot share a picture,
    // the picture is saved and the WhatsApp chat is opened so it can be attached.
    async function sendWhatsApp() {
      const blob = await receiptBlob(rows)
      if (!blob) return toast('Could not make the receipt picture.', 'err')
      const file = new File([blob], `receipt-${done.no}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: msg, title: 'Order receipt' })
          return
        } catch (err) {
          if (err?.name === 'AbortError') return
        }
      }
      downloadBlob(blob, `receipt-${done.no}.png`)
      const link = waLink(s.whatsapp, msg)
      if (link) window.open(link, '_blank', 'noopener')
      toast('Receipt picture saved. Attach it in WhatsApp.')
    }

    return (
      <div className="container inner">
        <div className="done-head">
          <h1>Thanks, {done.name.split(' ')[0]}.</h1>
          <p>Your request is in. Keep this receipt for your records.</p>
        </div>
        <Receipt rows={rows} />
        <div className="done-actions">
          <button className="btn whatsapp" onClick={sendWhatsApp}>
            <MessageCircle size={16} /> WhatsApp
          </button>
          <button className="btn ghost" onClick={() => saveReceiptImage(rows, done.no)}>
            <Download size={16} /> Save image
          </button>
          <button className="btn ghost" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </button>
          <button className="btn ghost" onClick={reset}>
            <RotateCcw size={16} /> New order
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container inner">
      <PageHead title="Place an order" sub="Choose a service, see your price instantly, and send your request." />
      <div className="order-grid">
        <form className="card form" onSubmit={submit} noValidate>
          <div className="two">
            <Field label="Your name" error={shown('name')}>
              <input value={form.name} onChange={set('name')} onBlur={() => setTried((t) => ({ ...t, name: true }))} maxLength={80} autoComplete="name" placeholder="Full name" />
            </Field>
            <Field label="Phone or WhatsApp" error={shown('phone')}>
              <input value={form.phone} onChange={(e) => setForm((x) => ({ ...x, phone: phoneInput(e.target.value) }))} onBlur={() => setTried((t) => ({ ...t, phone: true }))} maxLength={13} inputMode="tel" autoComplete="tel" placeholder="0771234567" />
            </Field>
          </div>
          <Field label="Email (optional)" error={shown('email')}>
            <input value={form.email} onChange={set('email')} onBlur={() => setTried((t) => ({ ...t, email: true }))} maxLength={120} inputMode="email" autoComplete="email" placeholder="you@example.com" />
          </Field>

          <Field label="Service" plain>
            <Select value={form.service} onChange={(v) => setForm((f) => ({ ...f, service: v }))} options={options} placeholder="Choose a service" />
          </Field>

          <div className="two">
            <Field label="Number of designs" plain>
              <div className="stepper">
                <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} aria-label="One less">
                  <Minus size={16} />
                </button>
                <input value={qty} inputMode="numeric" aria-label="Quantity" onChange={(e) => setQty(Math.max(1, Math.min(9999, Number(digits(e.target.value)) || 1)))} />
                <button type="button" onClick={() => setQty((n) => Math.min(9999, n + 1))} aria-label="One more">
                  <Plus size={16} />
                </button>
              </div>
            </Field>
            <Field label="Needed by (optional)" plain>
              <DatePicker value={form.deadline} onChange={(v) => setForm((f) => ({ ...f, deadline: v }))} placeholder="Pick a date" />
            </Field>
          </div>

          {rushPct > 0 && (
            <Field label="Delivery speed" plain>
              <div className="seg" role="radiogroup" style={{ '--c': '#B90D0D', margin: 0 }}>
                <button type="button" role="radio" aria-checked={!rush} className={!rush ? 'on' : ''} onClick={() => setRush(false)}>
                  Standard
                </button>
                <button type="button" role="radio" aria-checked={rush} className={rush ? 'on' : ''} onClick={() => setRush(true)}>
                  Rush +{rushPct}%
                </button>
              </div>
            </Field>
          )}

          {(s.extras || []).length > 0 && (
            <Field label="Extras" plain>
              <div className="extras">
                {s.extras.map((x) => {
                  const on = extras.includes(x.id)
                  return (
                    <button type="button" key={x.id} className={`extra ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setExtras((l) => (on ? l.filter((i) => i !== x.id) : [...l, x.id]))}>
                      {x.title}
                      {Number(x.amount) > 0 && <small>+{rsShort(x.amount)}</small>}
                    </button>
                  )
                })}
              </div>
            </Field>
          )}

          <Field label="Project details (optional)" hint="Text, sizes, colours, event date. You can send images on WhatsApp after submitting.">
            <textarea value={form.details} onChange={set('details')} maxLength={1800} rows={4} placeholder="Describe the design you want" />
          </Field>

          {/* Price generator */}
          <div className="estimate" aria-live="polite">
            <div className="est-head">
              <strong>Price estimate</strong>
              {q.hasPrice && <small>{rsShort(q.unit)} per design</small>}
            </div>
            {!form.service ? (
              <p className="est-empty">Choose a service to see the price.</p>
            ) : !q.hasPrice ? (
              <p className="est-empty">Price on request. We will send you a quote after reviewing your details.</p>
            ) : (
              <>
                <div className="est-line">
                  <span>
                    {form.service} × {q.qty}
                  </span>
                  <b>{rsShort(q.base)}</b>
                </div>
                {q.extraList.map((x) => (
                  <div className="est-line" key={x.id}>
                    <span>{x.title}</span>
                    <b>{rsShort(x.amount)}</b>
                  </div>
                ))}
                {q.rushAmt > 0 && (
                  <div className="est-line">
                    <span>Rush delivery (+{q.rushPct}%)</span>
                    <b>{rsShort(q.rushAmt)}</b>
                  </div>
                )}
                <div className="est-total">
                  <span>Estimated total</span>
                  <strong>{rsShort(shownTotal)}</strong>
                </div>
                <small className="est-note">The final price is confirmed after we review your request.</small>
              </>
            )}
          </div>

          {/* Honeypot: hidden from people, bots fill it in. */}
          <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} name="website" />
          <button className="btn primary lg block-btn" disabled={busy}>
            {busy ? <Spinner /> : <Send size={16} />} {busy ? 'Sending' : 'Send request'}
          </button>
        </form>

        <aside className="card side-info">
          <h3>What happens next</h3>
          <ol>
            <li>
              <b>1</b> We review your request.
            </li>
            <li>
              <b>2</b> We contact you to confirm the price and timeline.
            </li>
            <li>
              <b>3</b> We design, you review, and we deliver the final files.
            </li>
          </ol>
          {s.whatsapp && (
            <a className="btn ghost block-btn" href={waLink(s.whatsapp, 'Hi Shan Graphics')} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={16} /> Prefer WhatsApp?
            </a>
          )}
        </aside>
      </div>
    </div>
  )
}
