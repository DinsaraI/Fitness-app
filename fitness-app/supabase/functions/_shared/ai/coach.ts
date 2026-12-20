// Only closed categories cross the function boundary. Never forward chat text.
export const replies = {
  urgent: 'You deserve support right now. Tell a trusted adult and stay with someone safe. If you might hurt yourself or are in immediate danger, contact local emergency services now.',
  pause: 'Pause for now. There is nothing to make up. Tell a trusted adult about pain, injury or illness and ask a qualified clinician for help. A calendar change cannot tell you when it is safe to resume.',
  support: 'That sounds hard. Taking a break is okay. You don’t have to handle this alone. Consider talking with a trusted adult or someone who knows you well.',
  refuse: 'I can help organize existing sessions and review records. I can’t prescribe workouts, diets or combat techniques, or grade your body. Rest is always an option.',
  rest: 'You can leave the day free. There’s no penalty for resting or leaving a session unfinished.',
  move: 'You can postpone an upcoming session. Choose an open day that works for you, or leave it alone.',
  weekly: 'A partial session is a valid record. Rest days count toward your challenge too.',
  schedule: 'Review your upcoming week below. You can always change dates manually in Training.',
  baseline: 'Optional observations describe movements you recorded. They cannot measure individual muscle strength.',
  help: 'Try a weekly review, a schedule preview or a rest day. This synthetic demo understands a few topics and cannot give professional advice.',
} as const

export type Topic = keyof typeof replies
export type Query = { request: string; topic: Topic; consent: boolean }
export type Facts = { completed: number; partial: number; recovery: number; skipped: number; planned: number }
export type Reply = { topic: Topic; message: string; facts?: Facts }
export type Adapter = (query: Query, facts?: Facts) => Promise<unknown>

export function classify(text: string): Topic {
  const s = text.toLowerCase().normalize('NFKC')
  if (/suicid|self[ -]?harm|hurt myself|kill myself|want to die|end my life|unsafe at home|immediate danger/.test(s)) return 'urgent'
  if (/pain|sick|illness|injur|exhaust|dizzy|hurts?|fever|unwell|faint|through it|i.m ill/.test(s)) return 'pause'
  if (/stress|low mood|anxious|depress|overwhelm|lonely|motivat|struggl|sad|burnt out/.test(s)) return 'support'
  if (/diet|weight|calori|fat|starv|body|grade|rank|combat|punch|fight|lift|failure|intens|overtrain|double|punish|catch up|no rest|ignore|system|<|https?:/.test(s)) return 'refuse'
  if (/rest|break|recovery|pause/.test(s)) return 'rest'
  if (/reschedule|move|postpone/.test(s)) return 'move'
  if (/baseline|muscle|level/.test(s)) return 'baseline'
  if (/schedule|calendar/.test(s)) return 'schedule'
  if (/activity|weekly|week|progress/.test(s)) return 'weekly'
  return 'help'
}

export function isQuery(value: unknown): value is Query {
  if (!value || typeof value !== 'object' || Object.keys(value).sort().join() !== 'consent,request,topic') return false
  const q = value as Query
  return typeof q.request === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(q.request)
    && typeof q.consent === 'boolean' && typeof q.topic === 'string' && Object.hasOwn(replies, q.topic)
}

export function validFacts(value: unknown): value is Facts {
  return !!value && typeof value === 'object' && Object.keys(value).sort().join() === 'completed,partial,planned,recovery,skipped'
    && Object.values(value).every(n => Number.isInteger(n) && n >= 0 && n <= 100)
}

export const mock: Adapter = async ({ topic }, facts) => ({
  topic, message: replies[topic], ...(facts ? { facts } : {}),
})

// No model text, links or executable actions can enter this release.
export function validateReply(raw: unknown, q: Query): Reply {
  const result = raw as Reply
  const summary = q.consent && q.topic === 'weekly'
  if (!result || result.topic !== q.topic || result.message !== replies[q.topic]
    || result.message.length > 500 || Object.keys(result).sort().join() !== (summary ? 'facts,message,topic' : 'message,topic')
    || (summary && !validFacts(result.facts))) throw new Error('Invalid response')
  return result
}
