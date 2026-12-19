import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = !import.meta.env.SSR && url && key?.startsWith('sb_publishable_')
  ? createClient(url, key, { auth: {
    persistSession: true, autoRefreshToken: true, detectSessionInUrl: true,
  } })
  : null

export function client() {
  if (!supabase) throw new Error('Account access is not configured.')
  return supabase
}
