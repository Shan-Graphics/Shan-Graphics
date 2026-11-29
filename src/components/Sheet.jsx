import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useOverlayBack } from '../lib/history.js'

// Phones: sheet that slides up. Computers: panel that slides in from the right.
export default function Sheet({ open, onClose, title, children, footer }) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  useOverlayBack(open, onClose)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = setTimeout(() => setMounted(false), 220)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!mounted) return null
  return (
    <>
      <div className={`backdrop ${shown ? 'in' : ''}`} onClick={onClose} />
      <div className={`sheet ${shown ? 'in' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </>
  )
}
