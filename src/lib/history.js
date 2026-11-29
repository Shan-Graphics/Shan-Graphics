// Makes the phone/browser Back button walk back through the pages (and close pop-ups first),
// while the address bar always stays at the plain site address.
import { useEffect, useRef } from 'react'

const EP = Math.random().toString(36).slice(2) // marks history entries made by this page load
const st = { idx: 0, kinds: ['route'], overlays: [], skip: 0, navigate: null, ready: false }

export function setNavigate(fn) {
  st.navigate = fn
}

export function initHistory(url) {
  if (st.ready) return
  st.ready = true
  window.history.replaceState({ sg: 0, ep: EP }, '', url)
  window.addEventListener('popstate', onPop)
}

export function pushRoute(url) {
  st.idx += 1
  st.kinds.length = st.idx
  st.kinds[st.idx] = 'route'
  window.history.pushState({ sg: st.idx, ep: EP }, '', url)
}

export function replaceRoute(url) {
  window.history.replaceState({ sg: st.idx, ep: EP }, '', url)
}

function pushOverlay(close) {
  st.idx += 1
  st.kinds.length = st.idx
  st.kinds[st.idx] = 'overlay'
  st.overlays.push({ idx: st.idx, close })
  window.history.pushState({ sg: st.idx, ep: EP }, '', window.location.href)
  return st.idx
}

function dismissOverlay(id) {
  const k = st.overlays.findIndex((o) => o.idx === id)
  if (k === -1) return
  st.overlays.splice(k, 1)
  if (st.idx === id) {
    st.skip += 1
    window.history.back() // remove the entry this pop-up added
  }
}

function onPop(e) {
  const s = e.state
  if (!s || s.ep !== EP) return
  const to = s.sg
  if (st.skip > 0) {
    st.skip -= 1
    st.idx = to
    return
  }
  if (to < st.idx) {
    while (st.overlays.length && st.overlays[st.overlays.length - 1].idx > to) st.overlays.pop().close()
    let steps = 0
    for (let i = to + 1; i <= st.idx; i++) if (st.kinds[i] === 'route') steps++
    st.idx = to
    if (steps && st.navigate) st.navigate(-steps)
  } else if (to > st.idx) {
    let steps = 0
    for (let i = st.idx + 1; i <= to; i++) if (st.kinds[i] === 'route') steps++
    st.idx = to
    if (steps && st.navigate) st.navigate(steps)
  }
}

// While `open` is true, the Back button closes the pop-up instead of leaving the page
export function useOverlayBack(open, onClose) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    let byBack = false
    const id = pushOverlay(() => {
      byBack = true
      closeRef.current()
    })
    return () => {
      if (!byBack) dismissOverlay(id)
    }
  }, [open])
}
