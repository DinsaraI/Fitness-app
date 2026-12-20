import { isQuery, mock, validateReply, type Facts, type Adapter } from './coach.ts'

export type Gateway = {
  verify: (token: string, signal: AbortSignal) => Promise<string | null>
  reserve: (id: string, signal: AbortSignal) => Promise<boolean>
  summary: (signal: AbortSignal) => Promise<Facts>
  finish: (id: string, ok: boolean, signal: AbortSignal) => Promise<void>
}

const origins = ['https://dinsarai.github.io', 'http://localhost:5173', 'http://127.0.0.1:5173']

export async function handle(req: Request, db: Gateway, adapter: Adapter = mock, timeout = 6000) {
  const origin = req.headers.get('origin') ?? ''
  const headers = {
    'Access-Control-Allow-Origin': origins.includes(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store', Vary: 'Origin',
  }
  const fail = (status: number) => Response.json({ error: 'Coach unavailable', status }, { status, headers })
  if (origin && !origins.includes(origin)) return fail(403)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (req.method !== 'POST') return fail(405)
  const auth = req.headers.get('authorization')
  if (!auth || !/^Bearer [^\s]+$/.test(auth)) return fail(401)
  const signal = AbortSignal.timeout(timeout)
  const expired = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Error('Timeout')), { once: true }))
  async function run() {
    if (!await db.verify(auth!.slice(7), signal)) return fail(401)
    const reader = req.body?.getReader()
    if (!reader) return fail(400)
    const decoder = new TextDecoder()
    let text = '', bytes = 0
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.length
      if (bytes > 512) { void reader.cancel(); return fail(413) }
      text += decoder.decode(chunk.value, { stream: true })
    }
    let q: unknown
    try { q = JSON.parse(text + decoder.decode()) } catch { return fail(400) }
    if (!isQuery(q)) return fail(400)
    signal.throwIfAborted()
    if (!await db.reserve(q.request, signal)) return fail(429)
    let ok = false
    try {
      const facts = q.consent && q.topic === 'weekly' ? await db.summary(signal) : undefined
      signal.throwIfAborted()
      const reply = validateReply(await adapter(q, facts), q)
      ok = true
      return Response.json(reply, { headers })
    } finally {
      if (!signal.aborted) await db.finish(q.request, ok, signal)
    }
  }
  try { return await Promise.race([run(), expired]) }
  catch { return fail(signal.aborted ? 504 : 503) }
}
