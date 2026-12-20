import { handle } from '../_shared/ai/handler.ts'

// Only Supabase Auth and same-project RPCs. No privileged client or provider SDK.
Deno.serve((req: Request) => {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !key || (Deno.env.get('AI_PROVIDER') ?? 'mock') !== 'mock') {
    return Response.json({ error: 'Disabled' }, { status: 503 })
  }
  const headers = { apikey: key, Authorization: req.headers.get('authorization') ?? '', 'Content-Type': 'application/json' }
  async function rpc(name: string, args: object, signal: AbortSignal) {
    const response = await fetch(url + '/rest/v1/rpc/' + name, {
      method: 'POST', headers, body: JSON.stringify(args), signal, redirect: 'error',
    })
    if (!response.ok) throw new Error('RPC failed')
    return response.status === 204 ? null : response.json()
  }
  return handle(req, {
    async verify(_token, signal) {
      const res = await fetch(url + '/auth/v1/user', { headers, signal, redirect: 'error' })
      return res.ok ? (await res.json()).id : null
    },
    reserve: (id, signal) => rpc('coach_reserve', { p_id: id }, signal),
    finish: (id, ok, signal) => rpc('coach_finish', { p_id: id, p_ok: ok }, signal),
    summary: signal => rpc('coach_week', {}, signal),
  })
})
