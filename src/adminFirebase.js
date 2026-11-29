// Admin-only Firebase piece (Auth). Loaded only when the admin area is opened.
import { browserSessionPersistence, getAuth, setPersistence } from 'firebase/auth'
import { app } from './firebase.js'

export const auth = getAuth(app)
// The admin session ends when the browser tab is closed
export const authReady = setPersistence(auth, browserSessionPersistence).catch(() => {})
