// Phone numbers are 10 digits (for example 0771234567). +94 and 94 forms are turned into the 0 form.
export function normalizePhone(raw = '') {
  let d = String(raw).replace(/[^\d+]/g, '')
  if (d.startsWith('+94')) d = '0' + d.slice(3)
  else if (d.startsWith('0094')) d = '0' + d.slice(4)
  else if (d.startsWith('94') && d.length === 11) d = '0' + d.slice(2)
  return d.replace(/\D/g, '')
}

export function phoneError(raw, required = true) {
  const v = String(raw || '').trim()
  if (!v) return required ? 'Enter a phone number.' : ''
  const n = normalizePhone(v)
  if (n.length !== 10) return `A phone number needs 10 digits (you typed ${n.length}). Example: 0771234567`
  if (n[0] !== '0') return 'The number must start with 0. Example: 0771234567'
  return ''
}

export function emailError(raw) {
  const v = String(raw || '').trim()
  if (!v) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email. Example: name@example.com'
}

// Keeps only digits and a leading + while typing
export const phoneInput = (v) => v.replace(/[^\d+]/g, '').slice(0, 13)
