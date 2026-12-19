import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Auth = { loading: boolean; userId?: string; message?: string; retryLogout?: boolean }

export function useAuth() {
  const [auth, setAuth] = useState<Auth>({ loading: !!supabase })
  useEffect(() => {
    if (!supabase) return
    let alive = true
    let expiry: number | undefined
    let signingOut = false
    const callback = /(?:access_token|error|error_code)=/.test(window.location.hash)
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return
      window.clearTimeout(expiry)
      if (session && (!session.expires_at || session.expires_at * 1000 > Date.now())) {
        setAuth({ loading: false, userId: session.user.id })
        if (session.expires_at) {
          expiry = window.setTimeout(() => {
            if (alive) setAuth({ loading: false, message: 'Your session expired. Please sign in again.' })
          }, Math.max(0, session.expires_at * 1000 - Date.now()))
        }
      } else {
        if (callback && event === 'INITIAL_SESSION') {
          window.history.replaceState(null, '', window.location.pathname + '#/login')
        }
        setAuth({ loading: false, message: session ? 'Your session expired. Please sign in again.' : callback && event === 'INITIAL_SESSION'
          ? 'This confirmation link could not be used. Check your latest email or sign in.'
          : event === 'SIGNED_OUT' && !signingOut ? 'Your session ended. Please sign in again.' : undefined })
      }
    })
    async function logout() {
      if (!supabase) return
      signingOut = true
      setAuth({ loading: true })
      try {
        const { error } = await supabase.auth.signOut({ scope: 'local' })
        if (error) throw error
        if (alive) {
          window.location.hash = '/login'
          setAuth({ loading: false })
        }
      } catch {
        if (alive) setAuth({ loading: false, retryLogout: true, message: 'Sign-out could not be confirmed. Reconnect and retry before leaving this device.' })
      } finally {
        signingOut = false
      }
    }
    window.addEventListener('kinetix-signout', logout)
    return () => {
      alive = false
      data.subscription.unsubscribe()
      window.clearTimeout(expiry)
      window.removeEventListener('kinetix-signout', logout)
    }
  }, [])
  return auth
}

export function signOut() {
  window.dispatchEvent(new Event('kinetix-signout'))
}
