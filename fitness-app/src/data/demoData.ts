export type Activity = { id: string; name: string; variation: string }

const push = { id: 'push', name: 'Push-ups', variation: 'Incline' }
const squat = { id: 'squat', name: 'Squats', variation: 'Chair' }
const core = { id: 'core', name: 'Core movement', variation: 'Dead bug' }
const row = { id: 'row', name: 'Rows', variation: 'Resistance band' }
const walk = { id: 'walk', name: 'Walking', variation: 'Indoors' }
const cardio = { id: 'cardio', name: 'Boxing-inspired cardio', variation: 'Non-contact' }

export const templates = {
  'Strength & conditioning': { category: 'Strength', duration: '45 min', focus: 'Full body', activities: [push, squat, core] },
  'Upper body': { category: 'Strength', duration: '25 min', activities: [row, push] },
  'Lower body': { category: 'Strength', duration: '30 min', activities: [squat, walk] },
  'Full body': { category: 'Strength', duration: '30 min', activities: [row, squat, core] },
  Strength: { category: 'Strength', duration: '25 min', activities: [push, row, squat] },
  Conditioning: { category: 'General conditioning', duration: '20 min', activities: [walk, core] },
  'Non-contact cardio': { category: 'Conditioning', duration: '20 min', activities: [walk, cardio] },
  'Recovery day': { category: 'Planned recovery', activities: [] },
}

export type Session = {
  id: string
  date: string
  version?: string
  title: string
  category: string
  duration?: string
  focus?: string
  activities: Activity[]
  plan: 'upcoming' | 'rest' | 'rescheduled'
}

export type Result = { result: string; seconds?: string; notes: string; status: 'completed' | 'skipped' | 'unmarked' }
export type Outcome = 'completed' | 'partial' | 'recovery' | 'skipped'
export type RecordData = {
  sessionId: string
  notes: string
  outcome: Outcome
  results: Record<string, Result>
  elapsedMs: number
}
export type Log = RecordData & { savedAt: number }
export type Draft = RecordData & { runningSince: number | null; review: boolean }
