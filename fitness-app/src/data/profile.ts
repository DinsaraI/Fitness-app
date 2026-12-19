export const experience = ['Getting started', 'Returning to training', 'Regularly active'] as const
export const goals = [
  'Build general strength', 'Improve endurance', 'Improve mobility and coordination',
  'Keep a consistent exercise and recovery routine', 'Enjoy non-contact boxing conditioning',
] as const
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export type Profile = {
  name: string
  experience: string
  goals: string[]
  priority: string
  equipment: string[]
  days: string[]
  time: string
  activities: string
  dislikes: string
}

export const blankProfile: Profile = {
  name: '', experience: '', goals: [], priority: '', equipment: [],
  days: [], time: 'Flexible', activities: '', dislikes: '',
}

export const sampleProfile: Profile = {
  ...blankProfile, name: 'Alex', experience: experience[1], goals: [goals[0], goals[3]],
  priority: goals[3], equipment: ['Bodyweight'], activities: 'Strength and conditioning',
}
