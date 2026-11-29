import { useEffect, useState } from 'react'
import { rsFmt } from '../lib/pricing.js'
import { asset } from '../lib/assets.js'

// The receipt font is only downloaded when a receipt is shown
let fontAdded = false
function loadReceiptFont() {
  if (fontAdded || typeof document === 'undefined') return
  fontAdded = true
  const l = document.createElement('link')
  l.rel = 'stylesheet'
  l.href = 'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap'
  document.head.appendChild(l)
}

// One description of the receipt, used for the on-screen paper and for the saved image.
export function receiptRows(d, s) {
  const rows = [{ k: 'logo' }, { k: 'title', t: 'SHAN GRAPHICS' }, { k: 'center', t: 'GRAPHIC DESIGN STUDIO' }]
  const contact = [s.location, s.whatsapp || s.phone].filter(Boolean).join(' · ')
  if (contact) rows.push({ k: 'center', t: contact, small: true })
  rows.push({ k: 'rule' }, { k: 'center', t: 'ORDER REQUEST', bold: true })
  rows.push({ k: 'kv', a: 'No.', b: d.no }, { k: 'kv', a: 'Date', b: d.date }, { k: 'kv', a: 'Name', b: d.name }, { k: 'kv', a: 'Phone', b: d.phone })
  rows.push({ k: 'rule' }, { k: 'head', a: 'ITEM', q: 'QTY', b: 'AMOUNT' })
  rows.push({ k: 'item', a: d.service, q: d.qty, b: d.hasPrice ? rsFmt(d.base) : 'TBC' })
  if (d.hasPrice && d.unit > 0 && d.qty > 1) rows.push({ k: 'sub', t: `${d.qty} x Rs. ${rsFmt(d.unit)}` })
  d.extraList.forEach((e) => rows.push({ k: 'item', a: `+ ${e.title}`, q: '', b: Number(e.amount) > 0 ? rsFmt(e.amount) : '-' }))
  if (d.rushAmt > 0) rows.push({ k: 'item', a: `Rush delivery +${d.rushPct}%`, q: '', b: rsFmt(d.rushAmt) })
  rows.push({ k: 'rule' })
  rows.push({ k: 'total', a: 'TOTAL (EST.)', b: d.hasPrice ? `Rs. ${rsFmt(d.total)}` : 'ON REQUEST' })
  rows.push({ k: 'rule' })
  if (d.deadlineLabel) rows.push({ k: 'kv', a: 'Needed by', b: d.deadlineLabel })
  rows.push({ k: 'kv', a: 'Status', b: 'RECEIVED' })
  rows.push({ k: 'note', t: 'Estimate only. The final price is confirmed after we review your request.' })
  rows.push({ k: 'barcode', t: d.no })
  rows.push({ k: 'center', t: 'THANK YOU', bold: true }, { k: 'center', t: 'We will contact you shortly.', small: true })
  rows.push({ k: 'cut' })
  return rows
}

// Bar widths made from the order number (looks like a barcode)
export function barWidths(text) {
  const out = []
  for (const ch of text) {
    const c = ch.charCodeAt(0)
    out.push(1 + (c & 3), 1 + ((c >> 2) & 3), 1 + ((c >> 4) & 3), 1 + ((c >> 6) & 1))
  }
  return out
}

function Barcode({ text }) {
  const widths = barWidths(text)
  const total = widths.reduce((a, b) => a + b, 0)
  let x = 0
  return (
    <div className="rc-barcode">
      <svg viewBox={`0 0 ${total} 40`} preserveAspectRatio="none" aria-hidden="true">
        {widths.map((w, i) => {
          const el = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="40" fill="#1e1e1e" /> : null
          x += w
          return el
        })}
      </svg>
      <span>{text}</span>
    </div>
  )
}

function Row({ r }) {
  switch (r.k) {
    case 'logo':
      return <img className="rc-logo" src={asset('logo.png')} alt="" />
    case 'title':
      return <div className="rc-title">{r.t}</div>
    case 'center':
      return <div className={`rc-center ${r.small ? 'sm' : ''} ${r.bold ? 'b' : ''}`}>{r.t}</div>
    case 'rule':
      return <hr className="rc-rule" />
    case 'kv':
      return (
        <div className="rc-kv">
          <span>{r.a}</span>
          <b>{r.b}</b>
        </div>
      )
    case 'head':
    case 'item':
      return (
        <div className={`rc-item ${r.k === 'head' ? 'head' : ''}`}>
          <span className="n">{r.a}</span>
          <span className="q">{r.q}</span>
          <span className="p">{r.b}</span>
        </div>
      )
    case 'sub':
      return <div className="rc-sub">{r.t}</div>
    case 'total':
      return (
        <div className="rc-total">
          <span>{r.a}</span>
          <b>{r.b}</b>
        </div>
      )
    case 'note':
      return <p className="rc-note">{r.t}</p>
    case 'barcode':
      return <Barcode text={r.t} />
    case 'cut':
      return <div className="rc-cut">- - - - - - - - - - - - - - -</div>
    default:
      return null
  }
}

// The paper slides out of a printer slot
export default function Receipt({ rows }) {
  const [printed, setPrinted] = useState(false)
  useEffect(() => {
    loadReceiptFont()
  }, [])
  return (
    <div className="printer">
      <div className="slot" />
      <div className={`paper-wrap ${printed ? 'printed' : ''}`}>
        <div className="paper" id="receipt-paper" onAnimationEnd={() => setPrinted(true)}>
          {rows.map((r, i) => (
            <Row key={i} r={r} />
          ))}
        </div>
      </div>
    </div>
  )
}

const FONT = '"Space Mono", ui-monospace, Menlo, Consolas, monospace'
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

// Draws the same receipt onto a canvas and downloads it as a PNG picture
export async function renderReceiptCanvas(rows) {
  loadReceiptFont()
  try {
    await Promise.all([document.fonts.load(`400 13px ${FONT}`), document.fonts.load(`700 13px ${FONT}`)])
  } catch {
    /* fall back to the system monospace font */
  }
  let logo = null
  try {
    logo = await loadImage(asset('logo.png'))
  } catch {
    /* receipt works without the logo */
  }
  const W = 380, PAD = 24, M = 28, S = 2, T = 7, TW = 14
  const inner = W - PAD * 2
  const mctx = document.createElement('canvas').getContext('2d')
  const f = (w, sz) => `${w} ${sz}px ${FONT}`
  const wrap = (text, font) => {
    mctx.font = font
    const words = String(text).split(' ')
    const lines = []
    let line = ''
    for (const w of words) {
      const t = line ? `${line} ${w}` : w
      if (mctx.measureText(t).width > inner && line) {
        lines.push(line)
        line = w
      } else line = t
    }
    if (line) lines.push(line)
    return lines
  }
  const fit = (text, font, maxW) => {
    mctx.font = font
    let t = String(text)
    while (mctx.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -2) + '…'
    return t
  }
  const height = (r) =>
    ({ logo: 72, title: 32, center: r.small ? 17 : 21, rule: 18, kv: 21, head: 24, item: 21, sub: 17, total: 38, cut: 28 }[r.k] ??
    (r.k === 'note' ? wrap(r.t, f(400, 11)).length * 15 + 8 : r.k === 'barcode' ? 76 : 20))
  const H = rows.reduce((a, r) => a + height(r), 0) + PAD * 2 + T * 2

  const canvas = document.createElement('canvas')
  canvas.width = (W + M * 2) * S
  canvas.height = (H + M * 2) * S
  const ctx = canvas.getContext('2d')
  ctx.scale(S, S)
  ctx.fillStyle = '#ececef'
  ctx.fillRect(0, 0, W + M * 2, H + M * 2)

  // paper with torn edges
  ctx.save()
  ctx.shadowColor = 'rgba(16,16,24,0.22)'
  ctx.shadowBlur = 22
  ctx.shadowOffsetY = 8
  ctx.beginPath()
  ctx.moveTo(M, M + T)
  for (let x = 0; x < W; x += TW) {
    ctx.lineTo(M + x + TW / 2, M)
    ctx.lineTo(M + Math.min(x + TW, W), M + T)
  }
  ctx.lineTo(M + W, M + H - T)
  for (let x = W; x > 0; x -= TW) {
    ctx.lineTo(M + x - TW / 2, M + H)
    ctx.lineTo(M + Math.max(x - TW, 0), M + H - T)
  }
  ctx.closePath()
  ctx.fillStyle = '#fbfaf6'
  ctx.fill()
  ctx.restore()

  const x0 = M + PAD
  const x1 = M + W - PAD
  let y = M + T + PAD
  ctx.fillStyle = '#232323'
  ctx.textBaseline = 'alphabetic'
  for (const r of rows) {
    const h = height(r)
    const base = y + h - 6
    if (r.k === 'logo') {
      if (logo) {
        ctx.save()
        ctx.filter = 'grayscale(1) contrast(1.3)'
        ctx.drawImage(logo, M + W / 2 - 28, y + 4, 56, 56)
        ctx.restore()
      }
    } else if (r.k === 'title') {
      ctx.font = f(700, 21)
      ctx.textAlign = 'center'
      ctx.fillText(r.t, M + W / 2, base)
    } else if (r.k === 'center') {
      ctx.font = f(r.bold ? 700 : 400, r.small ? 10.5 : 12.5)
      ctx.textAlign = 'center'
      ctx.fillText(r.t, M + W / 2, base)
    } else if (r.k === 'rule' || r.k === 'cut') {
      ctx.save()
      ctx.strokeStyle = '#a9a59a'
      ctx.setLineDash([4, 3])
      if (r.k === 'cut') {
        ctx.font = f(400, 12)
        ctx.textAlign = 'center'
        ctx.fillStyle = '#8d8a80'
        ctx.fillText('- - - - - - - - - - - - - - -', M + W / 2, base)
      } else {
        ctx.beginPath()
        ctx.moveTo(x0, y + h / 2)
        ctx.lineTo(x1, y + h / 2)
        ctx.stroke()
      }
      ctx.restore()
    } else if (r.k === 'kv') {
      ctx.font = f(400, 12.5)
      ctx.textAlign = 'left'
      ctx.fillText(r.a, x0, base)
      ctx.font = f(700, 12.5)
      ctx.textAlign = 'right'
      ctx.fillText(fit(r.b, f(700, 12.5), inner - 80), x1, base)
    } else if (r.k === 'head' || r.k === 'item') {
      const font = f(r.k === 'head' ? 700 : 400, 12)
      ctx.font = font
      ctx.textAlign = 'left'
      ctx.fillText(fit(r.a, font, inner - 130), x0, base)
      ctx.textAlign = 'center'
      ctx.fillText(String(r.q), x1 - 92, base)
      ctx.textAlign = 'right'
      ctx.fillText(r.b, x1, base)
    } else if (r.k === 'sub') {
      ctx.font = f(400, 10.5)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#6a675e'
      ctx.fillText(r.t, x0 + 8, base)
      ctx.fillStyle = '#232323'
    } else if (r.k === 'total') {
      ctx.font = f(700, 14)
      ctx.textAlign = 'left'
      ctx.fillText(r.a, x0, base - 2)
      ctx.font = f(700, 17)
      ctx.textAlign = 'right'
      ctx.fillText(r.b, x1, base - 2)
    } else if (r.k === 'note') {
      ctx.font = f(400, 11)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#5b584f'
      wrap(r.t, f(400, 11)).forEach((ln, i) => ctx.fillText(ln, M + W / 2, y + 14 + i * 15))
      ctx.fillStyle = '#232323'
    } else if (r.k === 'barcode') {
      const widths = barWidths(r.t)
      const total = widths.reduce((a, b) => a + b, 0)
      const bw = inner - 20
      let x = x0 + 10
      widths.forEach((w, i) => {
        const pw = (w / total) * bw
        if (i % 2 === 0) {
          ctx.fillStyle = '#1e1e1e'
          ctx.fillRect(x, y + 6, pw, 38)
        }
        x += pw
      })
      ctx.fillStyle = '#232323'
      ctx.font = f(400, 11)
      ctx.textAlign = 'center'
      ctx.fillText(r.t, M + W / 2, y + 62)
    }
    y += h
  }

  return canvas
}

export async function receiptBlob(rows) {
  const canvas = await renderReceiptCanvas(rows)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function saveReceiptImage(rows, name) {
  const blob = await receiptBlob(rows)
  if (blob) downloadBlob(blob, `receipt-${name}.png`)
}
