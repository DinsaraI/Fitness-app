import test from 'node:test'
import assert from 'node:assert/strict'
import { zonedDate, dateKey, localDate } from '../src/data/dates.ts'
import { challengeDay, sessionStatus } from '../src/data/workouts.ts'
import { activitySummary } from '../src/data/progress.ts'
import { sessionReducer } from '../src/state/sessions.ts'
import { sampleProfile, validProfile } from '../src/data/profile.ts'

test('a saved instant is counted in the profile timezone across a month boundary', () => {
  const instant = new Date('2026-12-31T20:00:00Z')
  assert.equal(dateKey(zonedDate(instant,'Asia/Colombo')),'2027-01-01')
  assert.equal(dateKey(zonedDate(instant,'America/New_York')),'2026-12-31')
  const state = { today:localDate('2027-01-01'), timezone:'Asia/Colombo', sessions:[], logs:[{savedAt:+instant,outcome:'skipped'}] }
  const stats = activitySummary(state)
  assert.equal(stats.monthCount,1)
  assert.equal(stats.skipped,1)
  assert.equal(stats.completed,0)
})

test('future, missing, elapsed and completed challenges do not roll over', () => {
  const challenge = {start:'2026-12-31',length:100}
  const today = localDate('2026-12-15')
  assert.equal(challengeDay({ today,challenge }),0)
  assert.equal(challengeDay({ today,challenge:{...challenge,status:'completed'} }),100)
  assert.equal(challengeDay({ today:localDate('2027-12-31'),challenge }),100)
  assert.equal(challengeDay({ today,challenge:{...challenge,status:'missing'} }),0)
})

test('private edits leave saved outcomes alone until server confirmation', () => {
  const session = {id:'a',plan:'rescheduled'}
  const base = {timezone:'UTC',sessions:[session],logs:[{sessionId:'a',outcome:'partial',results:{}}],draft:null}
  const act=(s,type,extra)=>sessionReducer(s,{sessionId:'a',type,...extra})
  const edit=act(base,'correct')
  const reviewed=act(act(edit,'outcome',{outcome:'completed'}),'review',{now:100})
  assert.equal(sessionStatus(reviewed,session),'partial')
  assert.equal(act(reviewed,'save',{now:100}),reviewed)
  assert.deepEqual(act(reviewed,'discard'),base)
  assert.equal(act({...base,logs:[]},'start',{now:0}).draft.sessionId,'a')
})

test('profile options and text lengths are validated before sending', () => {
  assert.ok(validProfile(sampleProfile))
  for (const change of [{goals:[]},{days:['invalid']},{time:'5'},{equipment:['invalid']},{name:'x'.repeat(41)}]) {
    assert.ok(!validProfile({...sampleProfile,...change}))
  }
})
