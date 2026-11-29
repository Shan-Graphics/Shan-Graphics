import { useRef } from 'react'
import { Eraser } from 'lucide-react'
import { HEADLINE_COLORS, parseHeadline, stripColors } from '../lib/headline.js'

// Press Enter for a new line. Select words, then press a colour to colour them.
export default function HeadlineEditor({ value, onChange }) {
  const ref = useRef(null)
  const lines = parseHeadline(value)

  function colour(id) {
    const el = ref.current
    const a = el.selectionStart
    const b = el.selectionEnd
    if (a === b) return el.focus()
    const picked = stripColors(value.slice(a, b))
    const next = `${value.slice(0, a)}[${id}]${picked}[/${id}]${value.slice(b)}`
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a, a + picked.length + id.length * 2 + 5)
    })
  }

  return (
    <div className="hl-editor">
      <textarea ref={ref} value={value} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={220} placeholder="Type your headline. Press Enter for a new line." />
      <small className="muted hl-hint">Press Enter for a new line. Select some words, then press a colour dot.</small>
      <div className="hl-tools">
        <span>Colour selected words:</span>
        {HEADLINE_COLORS.map((c) => (
          <button type="button" key={c.id} className="hl-dot" style={{ '--c': c.hex }} onClick={() => colour(c.id)} aria-label={`Make selected text ${c.label}`} title={c.label} />
        ))}
        <button type="button" className="hl-clear" onClick={() => onChange(stripColors(value))}>
          <Eraser size={14} /> Clear colours
        </button>
      </div>
      <div className="hl-preview" aria-label="Preview">
        {lines.length === 0 ? (
          <span className="muted">Preview appears here</span>
        ) : (
          lines.map((line, li) => (
            <span className="hline" key={li}>
              {line.map((word, wi) => (
                <span className="hw" key={wi}>
                  {word.map((p, pi) => (
                    <span key={pi} className={p.c ? `hc-${p.c}` : undefined}>
                      {p.t}
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ))
        )}
      </div>
    </div>
  )
}
