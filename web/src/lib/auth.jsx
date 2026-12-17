import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api, connectRealtime, getToken, setToken } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())
  const [toast, setToast] = useState(null)
  const listeners = useRef(new Set())
  const rt = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const { user } = await api('/me')
      setUser(user)
      return user
    } catch {
      setToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { if (getToken()) refresh() }, [refresh])

  const toastTimer = useRef()
  const showToast = useCallback((t) => {
    setToast(typeof t === 'string' ? { text: t } : t)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 5000)
  }, [])


  useEffect(() => {
    if (!user?.id) return
    const conn = connectRealtime((event) => {
      if (event.type === 'wallet') setUser((u) => (u ? { ...u, walletBalance: event.balance } : u))
      if (event.type === 'request') showToast({ text: `New chat request from ${event.session.user.name}`, to: `/chat/${event.session.id}` })
      listeners.current.forEach((fn) => fn(event))
    })
    rt.current = conn
    return () => conn.close()
  }, [user?.id, showToast])

  const signIn = (token, u) => { setToken(token); setUser(u) }
  const signOut = () => { setToken(null); setUser(null) }
  const subscribe = useCallback((fn) => { listeners.current.add(fn); return () => listeners.current.delete(fn) }, [])
  const send = useCallback((data) => rt.current?.send(data), [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, refresh, signIn, signOut, subscribe, send, toast, showToast, setToast }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

/** Subscribe to realtime events for the lifetime of a component. */
export function useRealtime(handler) {
  const { subscribe } = useAuth()
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => subscribe((e) => ref.current(e)), [subscribe])
}
