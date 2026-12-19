export const movements = [
  { id: 'push', title: 'Push-ups', options: ['Wall', 'Incline', 'Knee', 'Standard'] },
  { id: 'squat', title: 'Squats', options: ['Chair', 'Bodyweight', 'Supported'] },
  { id: 'core', title: 'Core movements', options: ['Dead bug', 'Bird dog', 'Heel tap'] },
  { id: 'pull', title: 'Pull-ups', options: ['Assisted', 'Band-assisted', 'Unassisted'] },
] as const

export type Observation = { variation: string; reps: string; notes: string; recordedOn?: string }
export type Baseline = Record<string, Observation>

export function validReps(value: string) {
  return value === '' || (/^\d+$/.test(value) && Number(value) <= 2147483647)
}

export function hasObservation(entry?: Observation) {
  return !!entry && (entry.reps !== '' || !!entry.notes.trim())
}
