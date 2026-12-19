export const milestones = {
  foundation: { label: 'Level 1 — Foundation', color: '#777D87' },
  developing: { label: 'Level 2 — Developing', color: '#4C8DF6' },
  consistent: { label: 'Level 3 — Consistent', color: '#32C5B5' },
  advanced: { label: 'Level 4 — Advanced', color: '#9575F5' },
  achieved: { label: 'Level 5 — Achieved', color: '#C4F82A' },
}

type RecordDetails = {
  name: string
  milestone: keyof typeof milestones
  sessions: number
  lastSession: string
}

// These are illustrative practice milestones, independent of elapsed days or rest.
export const muscles = {
  chest: { name: 'Chest', milestone: 'achieved', sessions: 8, lastSession: 'Upper body' },
  shoulders: { name: 'Shoulders', milestone: 'advanced', sessions: 7, lastSession: 'Upper body' },
  biceps: { name: 'Biceps', milestone: 'developing', sessions: 4, lastSession: 'Strength' },
  triceps: { name: 'Triceps', milestone: 'developing', sessions: 3, lastSession: 'Upper body' },
  forearms: { name: 'Forearms', milestone: 'foundation', sessions: 2, lastSession: 'Strength' },
  core: { name: 'Core', milestone: 'consistent', sessions: 6, lastSession: 'Conditioning' },
  upperBack: { name: 'Upper back', milestone: 'consistent', sessions: 6, lastSession: 'Upper body' },
  lowerBack: { name: 'Lower back', milestone: 'foundation', sessions: 2, lastSession: 'Full body' },
  glutes: { name: 'Glutes', milestone: 'advanced', sessions: 7, lastSession: 'Lower body' },
  quadriceps: { name: 'Quadriceps', milestone: 'developing', sessions: 4, lastSession: 'Lower body' },
  hamstrings: { name: 'Hamstrings', milestone: 'consistent', sessions: 5, lastSession: 'Lower body' },
  calves: { name: 'Calves', milestone: 'foundation', sessions: 2, lastSession: 'Conditioning' },
} satisfies Record<string, RecordDetails>

export type MuscleId = keyof typeof muscles

export const unrecorded = { label: 'Not assessed', color: '#777D87' }

export function groupMilestone(id: MuscleId, records?: Partial<Record<MuscleId, keyof typeof milestones>>) {
  const value = records ? records[id] : muscles[id].milestone
  return value && Object.hasOwn(milestones, value) ? milestones[value] : unrecorded
}
