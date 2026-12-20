import { applyDemo, type Proposal } from '../data/coach.ts'
import { createContext, useContext } from 'react'
import type { MuscleId, milestones } from '../data/muscles.ts'
import type { Draft } from '../data/demoData.ts'
import { sampleProfile, type Profile } from '../data/profile.ts'
import type { Baseline } from '../data/baseline.ts'
import { createSchedule, type Schedule } from '../data/workouts.ts'
import { addDays, dateKey } from '../data/dates.ts'
import { sessionReducer, type SessionAction } from './sessions.ts'

export type Demo = Schedule & { profile: Profile; baseline: Baseline }
export type AccountData = Demo & {
  complete: boolean
  timezone: string
  milestones: Partial<Record<MuscleId, keyof typeof milestones>>
}
export type Account = {
  userId: string
  complete: boolean
  milestones: AccountData['milestones']
  busy: boolean
  confirmCoach: (change: Proposal) => Promise<boolean>
  saveSetup: (profile: Profile, baseline: Baseline | null) => Promise<boolean>
  saveDraft: (draft: Draft) => Promise<boolean>
  schedule: (date: string, choices: string[]) => Promise<boolean>
  move: (id: string, date: string) => Promise<boolean>
}
export type Action = SessionAction
  | { type: 'coach'; change: Proposal; now: number }
  | { type: 'setup'; profile: Profile; fresh: boolean; baseline: Baseline }
  | { type: 'clearBaseline' }
  | { type: 'syncDay'; now: Date }
  | { type: 'restore' }

export function createDemo(now: Date): Demo {
  return { profile: sampleProfile, baseline: {}, ...createSchedule(false, now) }
}

export const initialDemo = createDemo(new Date())

export function reducer(state: Demo, action: Action): Demo {
  switch (action.type) {
    case 'coach': return applyDemo(state, action.change, action.now)
    case 'restore': return createDemo(state.today)
    case 'syncDay': return dateKey(action.now) === dateKey(state.today)
      ? state : { ...state, today: addDays(action.now, 0) }
    case 'clearBaseline': return { ...state, baseline: {} }
    case 'setup': return {
      ...(action.fresh ? createSchedule(true, state.today) : state),
      profile: action.profile, baseline: action.baseline,
    }
    default: return sessionReducer(state, action)
  }
}

export const DemoContext = createContext<{ state: Demo; account?: Account; dispatch: (action: Action) => void } | null>(null)

export function useDemo() {
  const context = useContext(DemoContext)
  if (!context) throw new Error('Demo provider missing')
  return context
}
