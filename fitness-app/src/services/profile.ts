import { readEquipment, writeEquipment } from '../data/equipment'
import { client } from '../lib/supabase'
import { blankProfile, validProfile, type Profile } from '../data/profile'
import { movements, validReps, type Baseline } from '../data/baseline'
import { dateKey, zonedDate } from '../data/dates'
import type { AccountData } from '../state/demo'
import { loadSchedule } from './training'

export async function loadAccount(userId: string): Promise<AccountData> {
  const db = client()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  await db.from('profiles').upsert({ id: userId, timezone: zone },
    { onConflict: 'id', ignoreDuplicates: true }).throwOnError()
  const { data: row } = await db.from('profiles').select('display_name,experience,timezone,onboarding_completed_at')
    .eq('id', userId).single().throwOnError()
  const today = zonedDate(new Date(), row.timezone)
  const complete = !!row.onboarding_completed_at
  const [preferences, observations, challenges, milestones] = await Promise.all([
    db.from('fitness_preferences').select('*').eq('user_id', userId).maybeSingle().throwOnError(),
    db.from('baseline_records').select('*').eq('user_id', userId).throwOnError(),
    db.from('challenges').select('id,start_date,length_days,status').eq('user_id', userId)
      .in('status', ['active','completed']).order('start_date', { ascending: false }).throwOnError(),
    db.from('muscle_milestones').select('muscle_group_id,milestone').eq('user_id', userId).throwOnError(),
  ])
  const p = preferences.data
  if (complete && !p) throw new Error('Missing preferences')
  const profile = p ? {
    name: row.display_name, experience: row.experience, goals: p.goals, priority: p.priority,
    ...readEquipment(p.equipment), days: p.preferred_days, time: p.time_slot, activities: p.activities, dislikes: p.dislikes,
  } : blankProfile
  const baseline = Object.fromEntries(observations.data.map(item => [item.movement_id, {
    variation: item.variation, reps: item.repetitions?.toString() ?? '', notes: '', recordedOn: item.recorded_on,
  }]))
  const current = challenges.data.find(c => c.status === 'active') ?? challenges.data[0]
  const challenge: AccountData['challenge'] = current
    ? { id: current.id, start: current.start_date, length: current.length_days, status: current.status }
    : { start: dateKey(today), length: 100, status: 'missing' }
  return {
    complete, today, timezone: row.timezone, profile, baseline, challenge, draft: null,
    milestones: Object.fromEntries(milestones.data.map(m => [m.muscle_group_id, m.milestone])),
    ...await loadSchedule(userId, challenge),
  }
}

export async function saveSetup(userId: string, profile: Profile, baseline: Baseline | null) {
  if (!validProfile(profile)) throw new Error('Invalid profile')
  const observations = baseline && Object.entries(baseline).map(([movement, entry]) => {
    const definition = movements.find(m => m.id === movement)
    if (!definition?.options.some(option => option === entry.variation) || !validReps(entry.reps)) {
      throw new Error('Invalid observation')
    }
    return { movement, variation: entry.variation, repetitions: entry.reps === '' ? null : Number(entry.reps) }
  })
  const { equipment, otherEquipment, ...fields } = profile
  await client().rpc('save_setup', {
    p_user: userId,
    p_profile: { ...fields, equipment: writeEquipment(equipment, otherEquipment) },
    p_baseline: observations,
  }).throwOnError()
}
