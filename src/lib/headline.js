// The headline can contain line breaks and coloured words, written as [red]word[/red].
export const HEADLINE_COLORS = [
  { id: 'red', label: 'Red', hex: '#B90D0D' },
  { id: 'orange', label: 'Orange', hex: '#E8590C' },
  { id: 'blue', label: 'Blue', hex: '#2F6FE4' },
  { id: 'green', label: 'Green', hex: '#1F9D55' },
]
const RE = /\[(red|orange|blue|green)\]([\s\S]*?)\[\/\1\]/g

export const stripColors = (text = '') => text.replace(RE, '$2')
export const plainHeadline = (text = '') => stripColors(text).replace(/\s*\n\s*/g, ' ').trim()

// Returns lines; each line is a list of words; each word is a list of {t, c} pieces (c = colour or null)
export function parseHeadline(text = '') {
  const segs = []
  let last = 0
  let m
  RE.lastIndex = 0
  while ((m = RE.exec(text))) {
    if (m.index > last) segs.push({ t: text.slice(last, m.index), c: null })
    segs.push({ t: m[2], c: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) segs.push({ t: text.slice(last), c: null })

  const lines = [[]]
  let word = null
  const flush = () => {
    if (word) lines[lines.length - 1].push(word)
    word = null
  }
  for (const seg of segs) {
    for (const ch of seg.t) {
      if (ch === '\n') {
        flush()
        lines.push([])
      } else if (/\s/.test(ch)) flush()
      else {
        if (!word) word = []
        const lastPiece = word[word.length - 1]
        if (lastPiece && lastPiece.c === seg.c) lastPiece.t += ch
        else word.push({ t: ch, c: seg.c })
      }
    }
  }
  flush()
  return lines.filter((l) => l.length)
}
