import test from 'node:test'
import assert from 'node:assert/strict'
import { validReps, hasObservation } from '../src/data/baseline.ts'
import { dateKey, localDate } from '../src/data/dates.ts'
import { initialDemo, reducer } from '../src/state/demo.ts'
import { elapsed, formatDuration } from '../src/state/sessions.ts'
import { challengeDay, workoutOn, sessionStatus } from '../src/data/workouts.ts'
import { activitySummary } from '../src/data/progress.ts'

const { today } = initialDemo
const sessionId = workoutOn(initialDemo, today).session.id
const apply = (state, type, payload) => reducer(state, { type, sessionId, ...payload })
const start = () => apply(initialDemo, 'start', { now: 1000 })
const fresh = () => apply(initialDemo, 'setup', { fresh: true, profile: initialDemo.profile, baseline: {} })

test('blank, zero, notes only, invalid repetitions and variation records stay distinct', () => {
  for (const input of ['', '0', '12']) assert.ok(validReps(input))
  for (const input of [' ', '3.5', '1e4', 'abc', '-2', 'Infinity']) assert.ok(!validReps(input))
  assert.ok(!hasObservation({ notes: '', reps: '' }))
  assert.ok(hasObservation({ notes: 'Example', reps: '' }))
  const entry = { notes: '', reps: '0', variation: 'Wall' }
  assert.ok(hasObservation(entry))
  const withEntry = apply(initialDemo, 'setup', { fresh: false, profile: initialDemo.profile, baseline: { push: entry } })
  assert.deepEqual(withEntry.baseline.push, entry)
  assert.deepEqual(apply(withEntry, 'clearBaseline').baseline, {})
  assert.deepEqual(withEntry.logs, initialDemo.logs)
})

test('a fresh start has day 1 and empty history, restoring fixtures returns to day 18', () => {
  const state = fresh()
  assert.equal(challengeDay(state), 1)
  assert.equal(activitySummary(state).history.length, 0)
  assert.equal(challengeDay(apply(state, 'restore')), 18)
  assert.equal(workoutOn(state, today).session.id, sessionId)
  for (const session of state.sessions) assert.equal(dateKey(localDate(session.date)), session.date)
})

test('planned rest, rescheduled and missing dates do not open drafts', () => {
  for (const plan of ['rest', 'rescheduled', 'missing']) {
    const session = initialDemo.sessions.find(item => item.plan === plan)
    const state = apply(initialDemo, 'start', { sessionId: session?.id ?? 'missing', now: 1000 })
    assert.equal(state.draft, null)
    assert.equal(sessionStatus(state, session), session ? plan : 'unscheduled')
  }
  assert.ok(activitySummary(initialDemo).restDays > 0)
})

test('timer counts elapsed wall time once, ignores repeat starts and excludes pauses', () => {
  const active = start()
  assert.equal(elapsed(active.draft, 4250), 3250)
  assert.deepEqual(apply(active, 'start', { now: 4250 }).draft, active.draft)
  const paused = apply(active, 'pause', { now: 4250 })
  assert.equal(elapsed(paused.draft, 99000), 3250)
  const resumed = apply(paused, 'resume', { now: 100000 })
  const duplicate = apply(resumed, 'resume', { now: 104000 })
  assert.equal(elapsed(duplicate.draft, 105000), 8250)
  const review = apply(duplicate, 'review', { now: 106000 })
  assert.equal(elapsed(review.draft, 500000), 9250)
  const reset = apply(apply(review, 'edit'), 'reset', { now: 500000 })
  assert.equal(elapsed(reset.draft, 600000), 0)
  assert.equal(formatDuration(62000), '01:02')
  assert.equal(formatDuration(3601000), '60:01')
})

test('draft discard preserves logs and schedule, saving requires review', () => {
  const active = start()
  assert.equal(workoutOn(active, today).status, 'inProgress')
  assert.deepEqual(apply(active, 'save', { now: 5000 }), active)
  assert.deepEqual(apply(active, 'discard'), initialDemo)
})

for (const outcome of ['completed', 'partial', 'recovery']) {
  test(outcome + ' is reflected in the calendar, totals and history exactly once', () => {
    let state = apply(fresh(), 'start', { now: 1000 })
    const value = { result: 'sample', notes: 'demo', status: 'skipped' }
    if (outcome === 'partial') state = apply(state, 'activity', { activityId: 'push', value })
    state = apply(state, 'review', { partial: outcome === 'partial', now: 6000 })
    if (outcome === 'recovery') state = apply(state, 'outcome', { outcome })
    state = apply(state, 'save', { now: +today })
    assert.equal(state.draft, null)
    assert.equal(workoutOn(state, today).status, outcome)
    assert.equal(state.logs[0].elapsedMs, 5000)
    assert.equal(state.logs[0].outcome, outcome)
    if (outcome === 'partial') assert.deepEqual(state.logs[0].results.push, value)
    const edited = apply(state, 'editNotes', { notes: 'Updated' })
    assert.equal(edited.logs[0].notes, 'Updated')
    assert.equal(edited.logs[0].savedAt, state.logs[0].savedAt)
    const repeated = apply(apply(edited, 'start', { now: 7000 }), 'save', { now: 9000 })
    assert.deepEqual(edited, repeated)
    const stats = activitySummary(repeated)
    assert.equal(stats.history.length, 1)
    assert.equal(stats.weekCount, 1)
    assert.equal(stats.monthCount, 1)
    assert.equal(stats[outcome], 1)
    assert.equal(challengeDay(repeated), 1)
  })
}
