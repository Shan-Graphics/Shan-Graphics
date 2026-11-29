export const rsFmt = (n) => Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const rsShort = (n) => `Rs. ${Number(n || 0).toLocaleString('en-LK')}`

// Label shown on service cards
export function priceLabel(sv, fallback = 'Get a quote') {
  const a = Number(sv?.amount) || 0
  if (a > 0) return `From ${rsShort(a)}`
  return sv?.price || fallback
}

// The price generator: service price x quantity, plus extras, plus a rush surcharge
export function quote({ settings, service, qty = 1, rush = false, extras = [] }) {
  const svc = settings.services.find((s) => s.title === service)
  const unit = Number(svc?.amount) || 0
  const q = Math.max(1, Math.min(9999, Number(qty) || 1))
  const base = unit * q
  const extraList = (settings.extras || []).filter((e) => extras.includes(e.id) && Number(e.amount) > 0)
  const extrasTotal = extraList.reduce((sum, e) => sum + Number(e.amount), 0)
  const sub = base + extrasTotal
  const rushPct = Number(settings.rushPercent) || 0
  const rushAmt = rush && rushPct > 0 ? Math.round((sub * rushPct) / 100) : 0
  return { hasPrice: unit > 0, unit, qty: q, base, extraList, extrasTotal, rushPct, rushAmt, total: sub + rushAmt }
}
