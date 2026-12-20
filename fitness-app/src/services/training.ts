import { client } from '../lib/supabase'
import { movements, validReps } from '../data/baseline'
import { addDays, dateKey, localDate } from '../data/dates'
import type { Session, Result, Draft, Outcome, Log } from '../data/demoData'
import type { Schedule } from '../data/workouts'

export const choices = [
  ...movements.map(m => ({ key: m.id, name: m.title })),
  { key: 'walk', name: 'Walking' }, { key: 'row', name: 'Rows' }, { key: 'cardio', name: 'Cardio' },
]

type Saved = {
  saved_at: string; elapsed_seconds: number; outcome: Outcome
  activity_logs: { session_activity_id: string; repetitions: number | null; elapsed_seconds: number | null; status: Result['status'] }[]
}
type Row = {
  id: string; scheduled_date: string; updated_at: string; title: string; category: string; plan: Session['plan']
  session_activities: { id: string; label: string; variation: string; sort_order: number }[]
  session_logs: Saved[] | Saved | null
}

export function mapSchedule(rows: Row[]) {
  const logs: Log[] = []
  const sessions = rows.map(row => {
    const log = Array.isArray(row.session_logs) ? row.session_logs[0] : row.session_logs
    if (log) logs.push({
      sessionId: row.id, savedAt: Date.parse(log.saved_at), elapsedMs: log.elapsed_seconds * 1000,
      outcome: log.outcome, notes: '',
      results: Object.fromEntries(log.activity_logs.map(a => [a.session_activity_id, {
        status: a.status, result: a.repetitions?.toString() ?? '', seconds: a.elapsed_seconds?.toString() ?? '', notes: '',
      }])),
    })
    return {
      id: row.id, date: row.scheduled_date, version: row.updated_at, title: row.title, category: row.category, plan: row.plan,
      activities: [...row.session_activities].sort((a,b) => a.sort_order - b.sort_order)
        .map(a => ({ id: a.id, name: a.label, variation: a.variation })),
    }
  })
  return { sessions, logs }
}

export function lastDate(challenge: Schedule['challenge']) {
  return dateKey(addDays(localDate(challenge.start), challenge.length - 1))
}

export async function loadSchedule(userId: string, challenge: Schedule['challenge'], id?: string) {
  if (!challenge.id || (id !== undefined && !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id))) {
    return { sessions: [], logs: [] }
  }
  // One bounded range (at most 100 cards) also supplies history and adjacent months.
  const query = client().from('training_sessions').select(`
    id,scheduled_date,updated_at,title,category,plan,
    session_activities(id,label,variation,sort_order),
    session_logs(saved_at,elapsed_seconds,outcome,activity_logs(session_activity_id,repetitions,elapsed_seconds,status))
  `).eq('user_id', userId).eq('challenge_id', challenge.id)
    .gte('scheduled_date', challenge.start).lte('scheduled_date', lastDate(challenge)).order('scheduled_date')
  if (id) query.eq('id', id)
  const { data } = await query.throwOnError()
  return mapSchedule(data)
}

export async function schedule(userId: string, challengeId: string, date: string, keys: string[]) {
  const selected = choices.filter(c => keys.includes(c.key)).map(c => ({ ...c, variation: 'Self-selected' }))
  if (keys.length !== selected.length) throw new Error('Invalid selection')
  await client().rpc('schedule_session', {
    p_user: userId, p_challenge: challengeId, p_date: date, p_choices: selected,
  }).throwOnError()
}

export async function move(userId: string, session: Session, date: string) {
  await client().from('training_sessions')
    .update({ scheduled_date: date, plan: session.plan === 'rest' ? 'rest' : 'rescheduled' })
    .eq('user_id', userId).eq('id', session.id).select('id').single().throwOnError()
}

export function sessionPayload(userId: string, session: Session, draft: Draft) {
  if (session.id !== draft.sessionId || !draft.review) throw new Error('Review first')
  const results = session.activities.map(({ id }) => {
    const entry = draft.results[id]
    const reps = entry?.result ?? ''
    const seconds = entry?.seconds ?? ''
    if (!validReps(reps) || !validReps(seconds)) throw new Error('Invalid result')
    return { id, status: entry?.status ?? 'unmarked', repetitions: reps === '' ? null : Number(reps),
      seconds: seconds === '' ? null : Number(seconds) }
  })
  return { p_user: userId, p_session: session.id, p_seconds: Math.floor(draft.elapsedMs / 1000),
    p_outcome: draft.outcome, p_results: results }
}

export async function saveDraft(userId: string, session: Session, draft: Draft) {
  await client().rpc('save_session', sessionPayload(userId, session, draft)).throwOnError()
}
