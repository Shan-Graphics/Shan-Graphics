import { useCallback, useRef } from 'react'

// Pauses a moving strip while it is off screen, so low-end phones do not animate what nobody sees
export function useOffscreenPause() {
  const io = useRef(null)
  return useCallback((node) => {
    io.current?.disconnect()
    if (!node || !('IntersectionObserver' in window)) return
    io.current = new IntersectionObserver(([e]) => {
      node.dataset.off = e.isIntersecting ? '' : '1'
    })
    io.current.observe(node.parentElement || node)
  }, [])
}
