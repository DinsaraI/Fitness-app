import assert from 'node:assert/strict'
import test from 'node:test'
import { createDemo, reducer } from '../src/state/demo.ts'
import { challengeDay, workoutOn } from '../src/data/workouts.ts'
import { activitySummary } from '../src/data/progress.ts'
import { dateKey, localDate } from '../src/data/dates.ts'

test('midnight advances the challenge and weekly chart without replacing a running draft', () => {
  const sunday = createDemo(localDate('2026-03-08'))
  const sessionId = workoutOn(sunday, sunday.today).session.id
  const active = reducer(sunday, { type: 'start', sessionId, now: 1000 })
  const monday = reducer(active, { type: 'syncDay', now: localDate('2026-03-09') })
  assert.equal(challengeDay(monday), 19)
  assert.equal(dateKey(activitySummary(monday).week[0].date), '2026-03-09')
  assert.equal(activitySummary(monday).weekCount, 0)
  assert.equal(workoutOn(monday, sunday.today).status, 'inProgress')
  assert.equal(monday.draft, active.draft)
  assert.equal(monday.logs, active.logs)
  assert.equal(monday.sessions, active.sessions)
  assert.equal(reducer(monday, { type: 'syncDay', now: monday.today }), monday)
})

test('reset after a year boundary uses the current local day and clears the previous draft', () => {
  const previous = createDemo(localDate('2026-12-31'))
  const sessionId = workoutOn(previous, previous.today).session.id
  const draft = reducer(previous, { type: 'start', sessionId, now: 0 })
  const next = reducer(draft, { type: 'syncDay', now: localDate('2027-01-01') })
  const restored = reducer(next, { type: 'restore' })
  assert.equal(restored.draft, null)
  assert.equal(challengeDay(restored), 18)
  assert.equal(workoutOn(restored, restored.today).session.date, '2027-01-01')
  assert.equal(activitySummary(restored).monthCount, 0)
})

test('a timer cannot restart during review and a different session cannot hijack the draft', () => {
  const state = createDemo(localDate('2026-01-20'))
  const sessionId = workoutOn(state, state.today).session.id
  const active = reducer(state, { type: 'start', sessionId, now: 1000 })
  const other = workoutOn(state, localDate('2026-01-21')).session.id
  assert.equal(reducer(active, { type: 'start', sessionId: other, now: 2000 }), active)
  assert.equal(reducer(active, { type: 'discard', sessionId: other }), active)
  const review = reducer(active, { type: 'review', sessionId, partial: true, now: 8000 })
  assert.equal(reducer(review, { type: 'resume', sessionId, now: 9000 }), review)
  assert.equal(review.draft.elapsedMs, 7000)
})
