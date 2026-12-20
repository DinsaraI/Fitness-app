import { client } from '../lib/supabase'
import { mock, validateReply, type Query, type Facts } from '../../supabase/functions/_shared/ai/coach'
import type { Thread } from '../state/coach'

// Both features require a separate, explicitly configured local Supabase stack.
export const localBackend = import.meta.env.DEV && import.meta.env.VITE_COACH_LOCAL === 'true'
  && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(import.meta.env.VITE_SUPABASE_URL ?? '')

export async function ask(query: Query, edge: boolean, facts?: Facts) {
  if (!edge) return validateReply(await mock(query, facts), query)
  if (!localBackend) throw Error('Disabled')
  const { data, error } = await client().functions.invoke('ai-coach', {
    body: query, signal: AbortSignal.timeout(9000),
  })
  if (error) throw Error('Unavailable')
  return validateReply(data, query)
}

export async function archive(thread: Thread) {
  if (!localBackend) throw Error('Disabled')
  const { data } = await client().rpc('coach_archive', {
    p_turns: thread.turns.map(({ user, topic }) => ({ user, topic })),
  }).throwOnError()
  return String(data)
}

type Stored = { id: string; coach_messages: { position: number; prompt: string; reply: string; topic: Thread['turns'][number]['topic'] }[] }

export async function history(userId: string): Promise<Thread[]> {
  if (!localBackend) throw Error('Disabled')
  const { data } = await client().from('coach_conversations').select('id,coach_messages(position,prompt,reply,topic)')
    .eq('user_id', userId).order('created_at', { ascending: false }).limit(10).throwOnError()
  return data.map((row: Stored) => ({
    id: row.id, saved: true,
    turns: row.coach_messages.sort((a,b) => a.position-b.position)
      .map(m => ({ user: m.prompt, assistant: m.reply, topic: m.topic })),
  }))
}

export async function erase(userId: string, id: string) {
  if (!localBackend) throw Error('Disabled')
  await client().from('coach_conversations').delete().eq('id', id).eq('user_id', userId).select('id').single().throwOnError()
}
