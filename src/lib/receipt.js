import { dateLabel } from '../components/DatePicker.jsx'
import { toDate } from './format.js'

const p2 = (n) => String(n).padStart(2, '0')

// Turns a saved order into the data the receipt needs (works for new and older orders)
export function receiptDataFromOrder(o) {
  const r = o.receipt || {}
  const created = toDate(o.createdAt) || new Date()
  const total = Number(r.total ?? o.estimate ?? 0)
  const extraList = Array.isArray(r.extras) ? r.extras : (o.extras || []).map((t) => ({ title: t, amount: 0 }))
  return {
    no: r.no || `SG-${String(created.getFullYear()).slice(2)}${p2(created.getMonth() + 1)}${p2(created.getDate())}-${String(o.id || '').slice(0, 4).toUpperCase()}`,
    date: `${created.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}  ${p2(created.getHours())}:${p2(created.getMinutes())}`,
    name: o.name || '',
    phone: o.phone || '',
    service: o.service || '',
    qty: Number(o.quantity) || 1,
    hasPrice: total > 0,
    unit: Number(r.unit) || 0,
    base: Number(r.base ?? (total > 0 ? total : 0)),
    extraList,
    rushPct: Number(r.rushPct) || 0,
    rushAmt: Number(r.rushAmt) || 0,
    total,
    deadlineLabel: o.deadline ? dateLabel(o.deadline) : '',
  }
}
