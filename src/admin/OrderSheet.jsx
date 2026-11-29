import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { Check, MessageCircle, Minus, Phone, Plus, Receipt as ReceiptIcon, UserPlus } from 'lucide-react'
import { db } from '../firebase.js'
import { DEFAULT_SETTINGS, STATUSES } from '../config.js'
import { useDocument } from '../hooks/useFirestore.js'
import Select from '../components/Select.jsx'
import { quote, rsShort } from '../lib/pricing.js'
import Sheet from '../components/Sheet.jsx'
import ReceiptSheet from './ReceiptSheet.jsx'
import { ConfirmButton, Field } from '../components/ui.jsx'
import { useToast } from '../components/Toast.jsx'
import { clamp, formatDate, phoneKey, telLink, waLink } from '../lib/format.js'
import { emailError, normalizePhone, phoneError, phoneInput } from '../lib/validate.js'

const EMPTY = { name: '', phone: '', email: '', service: '', details: '', deadline: '', status: 'new', price: '', paid: false, notes: '', quantity: 1, rush: false }

export default function OrderSheet({ open, order, customers, onClose }) {
  const toast = useToast()
  const isNew = !order
  const [f, setF] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  // How the price is decided: 'saved' (already set by you), 'estimate' (what the customer saw),
  // 'auto' (worked out from the service price) or 'manual' (typed by you)
  const [pm, setPm] = useState('auto')
  const { data: settingsDoc } = useDocument('settings', 'site')
  const S = useMemo(() => {
    const m = { ...DEFAULT_SETTINGS, ...(settingsDoc || {}) }
    if (!Array.isArray(m.services) || !m.services.length) m.services = DEFAULT_SETTINGS.services
    if (!Array.isArray(m.extras)) m.extras = []
    return m
  }, [settingsDoc])

  useEffect(() => {
    if (open) {
      setF(order ? { ...EMPTY, ...order, price: order.price ?? '' } : EMPTY)
      setPm(order && order.price != null ? 'saved' : order && Number(order.estimate) > 0 ? 'estimate' : 'auto')
    } else setShowReceipt(false)
    setTried(false)
  }, [open, order])

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  // The price follows the service, the number of designs and rush delivery, until you type your own price
  const extraIds = S.extras.filter((x) => (f.extras || []).includes(x.title)).map((x) => x.id)
  const autoQ = quote({ settings: S, service: f.service, qty: f.quantity || 1, rush: !!f.rush, extras: extraIds })
  const price = pm === 'manual' || pm === 'saved' ? String(f.price ?? '') : pm === 'estimate' ? String(f.estimate ?? '') : autoQ.hasPrice ? String(autoQ.total) : ''
  const retarget = () => setPm((m) => (m === 'estimate' ? 'auto' : m))
  const serviceOptions = [...S.services.map((x) => x.title), ...(f.service && !S.services.some((x) => x.title === f.service) ? [f.service] : []), 'Something else'].filter((v, i, a) => a.indexOf(v) === i)
  const known = f.phone && customers.some((c) => phoneKey(c.phone) === phoneKey(f.phone))

  async function save() {
    setTried(true)
    if (!f.name.trim()) return toast('Name is required.', 'err')
    if (phoneError(f.phone) || emailError(f.email)) return toast('Please fix the highlighted fields.', 'err')
    setBusy(true)
    const data = {
      name: clamp(f.name, 80),
      phone: normalizePhone(f.phone),
      email: clamp(f.email, 120).toLowerCase(),
      service: clamp(f.service, 80) || 'Other',
      details: clamp(f.details, 2000),
      deadline: clamp(f.deadline, 40),
      status: f.status,
      price: price === '' ? null : Number(price) || 0,
      quantity: Math.max(1, Number(f.quantity) || 1),
      rush: !!f.rush,
      paid: !!f.paid,
      notes: clamp(f.notes, 2000),
    }
    try {
      if (isNew) {
        await addDoc(collection(db, 'orders'), { ...data, source: 'admin', createdAt: serverTimestamp(), paidAt: data.paid ? serverTimestamp() : null })
      } else {
        const patch = { ...data }
        if (data.paid && !order.paid) patch.paidAt = serverTimestamp()
        if (!data.paid && order.paid) patch.paidAt = null
        await updateDoc(doc(db, 'orders', order.id), patch)
      }
      toast(isNew ? 'Order added.' : 'Order saved.')
      onClose()
    } catch {
      toast('Could not save the order.', 'err')
    } finally {
      setBusy(false)
    }
  }

  async function saveCustomer() {
    try {
      await addDoc(collection(db, 'customers'), {
        name: clamp(f.name, 80), phone: normalizePhone(f.phone), email: clamp(f.email, 120).toLowerCase(), notes: '', createdAt: serverTimestamp(),
      })
      toast('Saved to customers.')
    } catch {
      toast('Could not save the customer.', 'err')
    }
  }

  async function remove() {
    try {
      await deleteDoc(doc(db, 'orders', order.id))
      toast('Order deleted.')
      onClose()
    } catch {
      toast('Could not delete the order.', 'err')
    }
  }

  return (
    <>
    <Sheet
      open={open}
      onClose={onClose}
      title={isNew ? 'New order' : 'Order details'}
      footer={
        <>
          {!isNew && <ConfirmButton onConfirm={remove} label="Delete" confirmLabel="Sure?" />}
          <button className="btn primary grow" onClick={save} disabled={busy}>
            {busy ? 'Saving' : isNew ? 'Add order' : 'Save changes'}
          </button>
        </>
      }
    >
      {!isNew && order.createdAt && <p className="muted">Received {formatDate(order.createdAt)}{order.source === 'website' ? ' from the website' : ''}</p>}

      {f.phone && (
        <div className="quick">
          <a className="btn ghost" href={telLink(f.phone)}>
            <Phone size={18} /> Call
          </a>
          <a className="btn whatsapp" href={waLink(f.phone, `Hi ${f.name.split(' ')[0] || ''}, this is Shan Graphics about your ${f.service || 'design'} order.`)} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} /> WhatsApp
          </a>
        </div>
      )}

      {!isNew && (
        <button className="btn ghost block-btn receipt-btn" onClick={() => setShowReceipt(true)}>
          <ReceiptIcon size={16} /> View customer receipt
        </button>
      )}

      <div className="seg" role="radiogroup" aria-label="Status">
        {STATUSES.map((s) => (
          <button key={s.id} role="radio" aria-checked={f.status === s.id} className={f.status === s.id ? 'on' : ''} style={{ '--c': s.color }} onClick={() => setF((x) => ({ ...x, status: s.id }))}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="form flat">
        <Field label="Name"><input value={f.name} onChange={set('name')} maxLength={80} /></Field>
        <Field label="Phone" error={tried ? phoneError(f.phone) : ''}><input value={f.phone} onChange={(e) => setF((x) => ({ ...x, phone: phoneInput(e.target.value) }))} maxLength={13} inputMode="tel" placeholder="0771234567" /></Field>
        <Field label="Email (optional)" error={tried ? emailError(f.email) : ''}><input value={f.email} onChange={set('email')} maxLength={120} inputMode="email" placeholder="name@example.com" /></Field>
        <Field label="Service" plain>
          <Select value={f.service} onChange={(v) => { setF((x) => ({ ...x, service: v })); retarget() }} options={serviceOptions} placeholder="Choose a service" />
        </Field>
        <div className="two">
          <Field label="Number of designs" plain>
            <div className="stepper">
              <button type="button" onClick={() => { setF((x) => ({ ...x, quantity: Math.max(1, (Number(x.quantity) || 1) - 1) })); retarget() }} aria-label="One less">
                <Minus size={16} />
              </button>
              <input value={f.quantity || 1} inputMode="numeric" aria-label="Quantity" onChange={(e) => { setF((x) => ({ ...x, quantity: Math.max(1, Math.min(9999, Number(e.target.value.replace(/\D/g, '')) || 1)) })); retarget() }} />
              <button type="button" onClick={() => { setF((x) => ({ ...x, quantity: Math.min(9999, (Number(x.quantity) || 1) + 1) })); retarget() }} aria-label="One more">
                <Plus size={16} />
              </button>
            </div>
          </Field>
          {Number(S.rushPercent) > 0 && (
            <Field label="Delivery" plain>
              <button type="button" className={`toggle ${f.rush ? 'on' : ''}`} onClick={() => { setF((x) => ({ ...x, rush: !x.rush })); retarget() }} aria-pressed={!!f.rush}>
                {f.rush && <Check size={16} />} {f.rush ? `Rush +${S.rushPercent}%` : 'Standard'}
              </button>
            </Field>
          )}
        </div>
        {f.estimate > 0 && (
          <p className="muted est-hint">
            Customer estimate: Rs. {Number(f.estimate).toLocaleString()} · {f.quantity || 1} design{(f.quantity || 1) > 1 ? 's' : ''}
            {f.rush ? ' · rush' : ''}
            {f.extras?.length ? ` · ${f.extras.join(', ')}` : ''}
          </p>
        )}
        <Field label="Details"><textarea value={f.details} onChange={set('details')} rows={4} maxLength={2000} /></Field>
        <Field label="Needed by"><input type="date" value={f.deadline} onChange={set('deadline')} /></Field>
        <div className="two">
          <Field
            label="Price (Rs.)"
            hint={pm === 'estimate' ? 'Taken from the price the customer saw.' : pm === 'auto' && autoQ.hasPrice ? 'Worked out from the service price.' : undefined}
          >
            <input value={price} onChange={(e) => { setF((x) => ({ ...x, price: e.target.value.replace(/\D/g, '').slice(0, 9) })); setPm('manual') }} inputMode="numeric" placeholder="0" />
          </Field>
          <label className="field">
            <span>Payment</span>
            <button type="button" className={`toggle ${f.paid ? 'on' : ''}`} onClick={() => setF((x) => ({ ...x, paid: !x.paid }))} aria-pressed={f.paid}>
              {f.paid && <Check size={16} />} {f.paid ? 'Paid' : 'Not paid'}
            </button>
          </label>
        </div>
        {(pm === 'manual' || pm === 'saved') && autoQ.hasPrice && price !== String(autoQ.total) && (
          <button type="button" className="link auto-link" onClick={() => setPm('auto')}>
            Use the automatic price ({rsShort(autoQ.total)})
          </button>
        )}
        <Field label="Private notes"><textarea value={f.notes} onChange={set('notes')} rows={3} maxLength={2000} placeholder="Only you can see this" /></Field>
      </div>

      {f.phone && !known && (
        <button className="btn ghost block-btn" onClick={saveCustomer}>
          <UserPlus size={18} /> Save to customers
        </button>
      )}
    </Sheet>
    {!isNew && <ReceiptSheet open={open && showReceipt} order={order} onClose={() => setShowReceipt(false)} />}
    </>
  )
}
