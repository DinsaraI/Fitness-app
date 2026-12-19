import type { Draft, Log, Outcome, Result } from '../data/demoData.ts'
import type { Schedule } from '../data/workouts.ts'

export type SessionAction = { sessionId: string } & (
  | { type: 'start' | 'pause' | 'resume' | 'reset' | 'save'; now: number }
  | { type: 'review'; partial: boolean; now: number }
  | { type: 'activity'; activityId: string; value: Result }
  | { type: 'notes' | 'editNotes'; notes: string }
  | { type: 'outcome'; outcome: Outcome }
  | { type: 'edit' | 'discard' | 'correct' }
)

export function elapsed(draft: Draft, now: number) {
  return draft.elapsedMs + (draft.runningSince === null ? 0 : Math.max(0, now - draft.runningSince))
}

export function formatDuration(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

// Keep the draft separate. Calendar status and history derive from the same saved log.
export function sessionReducer<T extends Schedule>(state: T, action: SessionAction): T {
  const { draft, logs } = state
  const { sessionId } = action
  const saved = logs.find(log => log.sessionId === sessionId)

  if (action.type === 'editNotes') {
    return saved ? { ...state, logs: logs.map(log => log === saved ? { ...log, notes: action.notes } : log) } : state
  }
  if (action.type === 'correct' && saved && !draft && state.timezone) {
    return { ...state, draft: { ...saved, runningSince: null, review: false } }
  }
  if (saved && draft?.sessionId !== sessionId) return state
  if (action.type === 'start') {
    const session = state.sessions.find(item => item.id === sessionId)
    if (draft || !session || (!state.timezone && session.plan !== 'upcoming')) return state
    return { ...state, draft: {
      sessionId, results: {}, notes: '', outcome: session.plan === 'rest' ? 'recovery' : 'completed', review: false,
      elapsedMs: 0, runningSince: action.now,
    } }
  }
  if (!draft || draft.sessionId !== sessionId) return state
  const update = (patch: Partial<Draft>) => ({ ...state, draft: { ...draft, ...patch } })
  switch (action.type) {
    case 'activity': return update({ results: { ...draft.results, [action.activityId]: action.value } })
    case 'notes': return update({ notes: action.notes })
    case 'outcome': return update({ outcome: action.outcome })
    case 'pause': return update({ elapsedMs: elapsed(draft, action.now), runningSince: null })
    case 'resume': return draft.review || draft.runningSince !== null ? state : update({ runningSince: action.now })
    case 'reset': return update({ runningSince: null, elapsedMs: 0 })
    case 'review': return update({
      review: true, runningSince: null, elapsedMs: elapsed(draft, action.now),
      outcome: action.partial ? 'partial' : draft.outcome,
    })
    case 'edit': return update({ review: false })
    case 'discard': return { ...state, draft: null }
    case 'save': {
      if (!draft.review || state.timezone) return state
      const { results, notes, outcome, elapsedMs } = draft
      const log: Log = { sessionId, results, notes, outcome, elapsedMs, savedAt: action.now }
      return { ...state, draft: null, logs: [log, ...logs] }
    }
    default: return state
  }
}
