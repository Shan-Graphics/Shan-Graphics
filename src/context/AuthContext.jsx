import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth'
import { auth, authReady } from '../adminFirebase.js'
import { ADMIN_EMAIL_HASH, IDLE_LOGOUT_MS } from '../config.js'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
const isOwner = async (u) => !!u && !!u.emailVerified && (await sha256((u.email || '').trim().toLowerCase())) === ADMIN_EMAIL_HASH

// After 3 wrong accounts in a row, sign-in pauses for 5 minutes (a deterrent; the real lock is in the Firebase rules)
const LOCK_KEY = 'sg_admin_lock'
const readLock = () => {
  try {
    return JSON.parse(sessionStorage.getItem(LOCK_KEY) || '{}')
  } catch {
    return {}
  }
}
const writeLock = (v) => {
  try {
    sessionStorage.setItem(LOCK_KEY, JSON.stringify(v))
  } catch {
    /* private mode: ignore */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const idle = useRef()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u && !(await isOwner(u))) {
        // Any other Google account is signed straight back out.
        await signOut(auth)
        const count = (readLock().count || 0) + 1
        writeLock({ count, until: count >= 3 ? Date.now() + 5 * 60 * 1000 : 0 })
        setError('That account is not allowed to sign in here.')
        setUser(null)
      } else {
        if (u) writeLock({})
        setUser(u)
      }
      setLoading(false)
    })
    return () => typeof unsub === 'function' && unsub()
  }, [])

  // Sign out automatically after a period with no activity.
  useEffect(() => {
    if (!user) return
    const reset = () => {
      clearTimeout(idle.current)
      idle.current = setTimeout(() => signOut(auth), IDLE_LOGOUT_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      clearTimeout(idle.current)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [user])

  const login = useCallback(async () => {
    setError('')
    const lock = readLock()
    if (lock.until && Date.now() < lock.until) {
      return setError(`Too many attempts. Try again in ${Math.ceil((lock.until - Date.now()) / 60000)} minute(s).`)
    }
    if (lock.until) writeLock({})
    // No email is pre-filled: Google always asks which account to use
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      await authReady
      await signInWithPopup(auth, provider)
    } catch (e) {
      if (e.code === 'auth/popup-blocked') return signInWithRedirect(auth, provider)
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return
      if (e.code === 'auth/unauthorized-domain')
        return setError('This website address is not authorised yet. Add it in Firebase under Authentication, Settings, Authorized domains.')
      if (e.code === 'auth/operation-not-allowed')
        return setError('Google sign-in is not enabled. Turn it on in Firebase under Authentication, Sign-in method.')
      setError('Sign-in failed. Please try again.')
    }
  }, [])

  const logout = useCallback(() => signOut(auth), [])

  return <Ctx.Provider value={{ user, loading, error, login, logout }}>{children}</Ctx.Provider>
}
