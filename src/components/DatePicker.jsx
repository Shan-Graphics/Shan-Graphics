import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

const pad = (n) => String(n).padStart(2, '0')
export const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromIso = (v) => {
  if (!v) return null
  const [y, m, d] = v.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export const dateLabel = (v) =>
  fromIso(v)?.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) || ''

// Calendar pop-up: animated month changes, quick picks, past days are disabled.
export default function DatePicker({ value, onChange, placeholder = 'Pick a date' }) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const sel = fromIso(value)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => new Date((sel || today).getFullYear(), (sel || today).getMonth(), 1))
  const [dir, setDir] = useState(1)
  const [pos, setPos] = useState({ up: false, right: false })
  const root = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = (e) => root.current && !root.current.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  function show() {
    const r = root.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom
    setPos({ up: below < 400 && r.top > below, right: r.left + 320 > window.innerWidth })
    const base = sel || today
    setView(new Date(base.getFullYear(), base.getMonth(), 1))
    setOpen(true)
  }
  const go = (d) => {
    setDir(d)
    setView(new Date(view.getFullYear(), view.getMonth() + d, 1))
  }
  const pick = (d) => {
    onChange(toIso(d))
    setOpen(false)
  }

  const first = new Date(view.getFullYear(), view.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))]
  const canGoBack = view > new Date(today.getFullYear(), today.getMonth(), 1)
  const quick = [
    { label: 'Tomorrow', d: addDays(today, 1) },
    { label: 'In 3 days', d: addDays(today, 3) },
    { label: 'Next week', d: addDays(today, 7) },
    { label: 'In 2 weeks', d: addDays(today, 14) },
  ]

  return (
    <div ref={root} className={`select dp ${open ? 'open' : ''}`}>
      <button type="button" className="select-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? setOpen(false) : show())}>
        <span className={value ? '' : 'ph'}>{value ? dateLabel(value) : placeholder}</span>
        <CalendarDays size={17} />
      </button>
      {open && (
        <div className={`dp-pop ${pos.up ? 'up' : ''} ${pos.right ? 'right' : ''}`} role="dialog" aria-label="Choose a date">
          <div className="dp-head">
            <button type="button" className="dp-nav" onClick={() => go(-1)} disabled={!canGoBack} aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <strong key={`${view.getFullYear()}-${view.getMonth()}`} className={`dp-title ${dir > 0 ? 'next' : 'prev'}`}>
              {MONTHS[view.getMonth()]} {view.getFullYear()}
            </strong>
            <button type="button" className="dp-nav" onClick={() => go(1)} aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="dp-week">
            {DAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className={`dp-grid ${dir > 0 ? 'next' : 'prev'}`} key={`g-${view.getFullYear()}-${view.getMonth()}`}>
            {cells.map((d, i) =>
              d ? (
                <button
                  type="button"
                  key={i}
                  disabled={d < today}
                  className={`dp-day ${sel && toIso(d) === toIso(sel) ? 'sel' : ''} ${toIso(d) === toIso(today) ? 'today' : ''}`}
                  onClick={() => pick(d)}
                >
                  {d.getDate()}
                </button>
              ) : (
                <span key={i} />
              )
            )}
          </div>
          <div className="dp-quick">
            {quick.map((q) => (
              <button type="button" key={q.label} onClick={() => pick(q.d)}>
                {q.label}
              </button>
            ))}
            {value && (
              <button
                type="button"
                className="clear"
                onClick={() => {
                  onChange('')
                  setOpen(false)
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
