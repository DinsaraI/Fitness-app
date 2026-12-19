import { templates, type Session, type Log, type Draft } from './demoData.ts'
import { addDays, dateKey, localDate } from './dates.ts'

export const workoutStatuses = {
  completed: { label: 'Completed', color: '#22C55E' },
  skipped: { label: 'Skipped', color: '#989EAA' },
  upcoming: { label: 'Upcoming', color: '#4C8DF6' },
  rest: { label: 'Planned rest', color: '#9575F5' },
  rescheduled: { label: 'Rescheduled', color: '#F59E0B' },
  unscheduled: { label: 'Unscheduled', color: '#777D87' },
  inProgress: { label: 'In progress', color: '#C4F82A' },
  partial: { label: 'Partial', color: '#32C5B5' },
  recovery: { label: 'Recovery logged', color: '#9575F5' },
}

const samples: [number, keyof typeof templates, 'rescheduled'?][] = [
  [-16, 'Full body'], [-15, 'Recovery day'], [-13, 'Upper body'], [-11, 'Conditioning'],
  [-10, 'Recovery day'], [-9, 'Strength'], [-7, 'Full body'], [-6, 'Conditioning'],
  [-5, 'Recovery day'], [-4, 'Lower body'], [-3, 'Upper body', 'rescheduled'],
  [-2, 'Upper body'], [-1, 'Recovery day'], [0, 'Strength & conditioning'],
  [1, 'Non-contact cardio'], [2, 'Recovery day'], [3, 'Upper body'], [4, 'Strength', 'rescheduled'],
  [6, 'Strength'], [7, 'Recovery day'], [9, 'Full body'], [10, 'Recovery day'],
  [11, 'Conditioning'], [13, 'Lower body'], [15, 'Recovery day'],
]

export type Schedule = {
  today: Date
  sessions: Session[]
  logs: Log[]
  draft: Draft | null
  timezone?: string
  challenge: { start: string; length: number; id?: string; status?: 'active' | 'completed' | 'archived' | 'missing' }
}

export function createSchedule(fresh: boolean, anchor: Date): Schedule {
  const today = addDays(anchor, 0)
  const sessions: Session[] = []
  const logs: Log[] = []
  for (const [offset, title, moved] of samples) {
    if (fresh && offset < 0) continue
    const date = dateKey(addDays(today, offset))
    const id = 'session-' + date
    const plan = title === 'Recovery day' ? 'rest' : moved ?? 'upcoming'
    const template = templates[title]
    sessions.push({ ...template, id, date, title, plan })
    if (offset < 0 && plan === 'upcoming') {
      const partial = offset === -4
      logs.push({
        sessionId: id, savedAt: +localDate(date), elapsedMs: (partial ? 8 : 20) * 60000,
        notes: '', outcome: partial ? 'partial' : 'completed',
        results: Object.fromEntries(template.activities.map(({ id }, i) => [id, {
          status: partial && i > 0 ? 'skipped' : 'completed', result: '', notes: '',
        }])),
      })
    }
  }
  return {
    today, sessions, logs, draft: null,
    challenge: { start: dateKey(addDays(today, fresh ? 0 : -17)), length: 100 },
  }
}

export function challengeDay({ challenge, today }: Schedule) {
  if (challenge.status === 'missing') return 0
  if (challenge.status === 'completed') return challenge.length
  // Compare calendar day numbers, independently of daylight-saving time.
  const days = (Date.parse(dateKey(today)) - Date.parse(challenge.start)) / 86400000
  return Math.min(challenge.length, Math.max(0, days + 1))
}

export function sessionStatus(state: Schedule, session?: Session): keyof typeof workoutStatuses {
  if (!session) return 'unscheduled'
  const saved = state.logs.find(log => log.sessionId === session.id)
  if (saved) return saved.outcome
  return state.draft?.sessionId === session.id ? 'inProgress' : session.plan
}

export function workoutOn(state: Schedule, date: Date) {
  const key = dateKey(date)
  const session = state.sessions.find(item => item.date === key)
  const status = sessionStatus(state, session)
  return { session, status, title: session?.title ?? 'No workout scheduled' }
}
