import { useEffect, useRef, useState } from 'react'

export function useCountUp(value, duration = 700) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const target = Number(value) || 0
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setN(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return n
}

// Smoothly moves a number from its current value to a new one (used for the price estimate)
export function useTween(value, duration = 450) {
  const [n, setN] = useState(Number(value) || 0)
  const cur = useRef(Number(value) || 0)
  useEffect(() => {
    const b = Number(value) || 0
    const a = cur.current
    if (a === b) return
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const v = Math.round(a + (b - a) * (1 - Math.pow(1 - t, 3)))
      cur.current = v
      setN(v)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return n
}
