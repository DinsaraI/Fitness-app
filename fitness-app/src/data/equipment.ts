export const equipmentGroups = {
  'Basic': {
    'bodyweight': 'No additional equipment / bodyweight',
    'exercise_mat': 'Exercise mat',
    'jump_rope': 'Jump rope'
  },
  'Free weights': {
    'dumbbells': 'Dumbbells',
    'adjustable_dumbbells': 'Adjustable dumbbells',
    'kettlebells': 'Kettlebells',
    'barbell': 'Barbell',
    'weight_plates': 'Weight plates'
  },
  'Resistance': {
    'resistance_bands': 'Resistance bands',
    'mini_bands': 'Mini bands',
    'cable_machine': 'Cable machine'
  },
  'Gym setup': {
    'gym_access': 'Gym access',
    'flat_bench': 'Flat bench',
    'adjustable_bench': 'Adjustable bench',
    'pull_up_bar': 'Pull-up bar',
    'squat_rack': 'Squat rack',
    'assisted_pull_up_machine': 'Assisted pull-up machine'
  },
  'Cardio': {
    'treadmill': 'Treadmill',
    'stationary_bike': 'Stationary bike',
    'rowing_machine': 'Rowing machine',
    'elliptical': 'Elliptical'
  },
  'Non-contact conditioning': {
    'shadowboxing_space': 'Space for shadowboxing',
    'footwork_space': 'Space for footwork'
  },
  'Other': {
    'other': 'Other equipment'
  }
}

export const equipmentLabels: Record<string, string> = Object.assign({}, ...Object.values(equipmentGroups))

const legacy = new Map([
  ['Bodyweight', 'bodyweight'], ['Resistance bands', 'resistance_bands'], ['Gym access', 'gym_access'],
])

// The existing text[] stores a single optional description alongside the other ID.
export function readEquipment(values: string[]) {
  const ids = values.map(value => value.startsWith('other:') ? 'other' : legacy.get(value) ?? value)
  return {
    equipment: [...new Set(ids)],
    otherEquipment: values.find(value => value.startsWith('other:'))?.slice(6) ?? '',
  }
}

export function writeEquipment(ids: string[], description = '') {
  return ids.map(id => id === 'other' && description.trim() ? 'other:' + description.trim() : id)
}
