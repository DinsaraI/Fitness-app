import { equipmentLabels } from './equipment.ts'

export const experience = ['Getting started', 'Returning to training', 'Regularly active'] as const
export const goals = [
  'Build general strength', 'Improve endurance', 'Improve mobility and coordination',
  'Keep a consistent exercise and recovery routine', 'Enjoy non-contact boxing conditioning',
] as const
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const timeOptions = ['Flexible', 'Under 15 min', '15–30 min', '30–45 min', '45–60 min', 'Over 60 min']

export type Profile = {
  name: string
  experience: string
  goals: string[]
  priority: string
  equipment: string[]
  otherEquipment?: string
  days: string[]
  time: string
  activities: string
  dislikes: string
}

export function validProfile(p: Profile) {
  const allowed = (items: string[], list: readonly string[]) =>
    new Set(items).size === items.length && items.every(item => list.includes(item))
  return p.name.length <= 40 && experience.some(value => value === p.experience)
    && p.goals.length > 0 && allowed(p.goals, goals) && (!p.priority || p.goals.includes(p.priority))
    && allowed(p.days, weekdays) && allowed(p.equipment, Object.keys(equipmentLabels))
    && (p.otherEquipment ?? '').length <= 80 && timeOptions.includes(p.time)
    && p.activities.length <= 120 && p.dislikes.length <= 120
}

export const blankProfile: Profile = {
  name: '', experience: '', goals: [], priority: '', equipment: [],
  days: [], time: 'Flexible', activities: '', dislikes: '',
}

export const sampleProfile: Profile = {
  ...blankProfile, name: 'Alex', experience: experience[1], goals: [goals[0], goals[3]],
  priority: goals[3], equipment: ['bodyweight'], activities: 'Strength and conditioning',
}
