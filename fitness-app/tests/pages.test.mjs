import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { dateKey } from '../src/data/dates.ts'
import { sessionUrl, parseRoute } from '../src/routes.ts'

// Render the real route tree in memory with the project's own JSX tooling.
let server
let App, DemoApp, AuthForm, training, DemoContext, Progress
before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  const app = await server.ssrLoadModule('/src/App.tsx')
  App = app.default
  DemoApp = app.DemoApp
  AuthForm = (await server.ssrLoadModule('/src/pages/AuthPreview.tsx')).AuthForm
  training = await server.ssrLoadModule('/src/services/training.ts')
  DemoContext = (await server.ssrLoadModule('/src/state/demo.ts')).DemoContext
  Progress = (await server.ssrLoadModule('/src/pages/Progress.tsx')).Progress
})
after(async () => {
  await server?.close()
  delete globalThis.window
})

function render(hash) {
  globalThis.window = { location: { hash } }
  const route = parseRoute(hash)
  return renderToStaticMarkup(['login','register'].includes(route.page)
    ? createElement(App) : createElement(DemoApp, { route }))
}

const session = 'session-' + dateKey(new Date())
const pages = [
  ['#/', 'Sign in', 'Welcome back'],
  ['#/register', 'Register', 'Create an account'],
  ['#/onboarding?baseline', 'Setup', 'Optional baseline'],
  ['#/onboarding?fresh', 'Setup', 'Your profile'],
  ['#/home', 'Home', 'Muscle group levels', 'home'],
  ['#/training', 'Training', 'Coming up', 'training'],
  ['#/coach', 'Coach', 'Coming in a later phase', 'coach'],
  ['#/calendar', 'Calendar', 'Previous month', 'calendar'],
  ['#/progress', 'Progress', 'Session history', 'progress'],
  [sessionUrl(session, 'home'), 'Session', 'Start session', 'training'],
  ['#/training/session/unknown', 'Session', 'Session unavailable', 'training'],
  ['#/training/session', 'Session', 'Session unavailable', 'training'],
  ['#/not-a-screen', 'Page unavailable', 'Back to Home'],
]

for (const [hash, title, content, tab] of pages) {
  test(`${hash} renders one Kinetix title and the correct navigation`, t => {
    const errors = t.mock.method(console, 'error', () => {})
    const html = render(hash)
    assert.ok(html.includes(`<title>${title} · Kinetix</title>`))
    assert.ok(html.includes(content))
    assert.ok(html.includes('aria-label="Kinetix Home"'))
    assert.ok(html.includes('src="/kinetix.svg"'))
    assert.equal(html.match(/aria-current="page"/g)?.length ?? 0, tab ? 1 : 0)
    if (tab) assert.ok(html.includes(`href="#/${tab}" aria-current="page"`))
    else assert.ok(!html.includes('class="bottom-nav"'))
    assert.deepEqual(errors.mock.calls.map(call => call.arguments[0]), [])
  })
}

test('Home, Training and Calendar link to the same session and preserve the origin', () => {
  for (const from of ['home', 'training', 'calendar']) {
    assert.ok(render('#/' + from).includes(sessionUrl(session, from)))
    assert.ok(render(sessionUrl(session, from)).includes(`href="#/${from}?date=${dateKey(new Date())}"`))
  }
})

test('credentials are only accepted with a configured client, and protected links do not open demo', () => {
  assert.match(render('#/login'), /Account access is unavailable/)
  assert.doesNotMatch(render('#/login'), /<form/)
  globalThis.window = { location: { hash: '#/home' } }
  assert.doesNotMatch(renderToStaticMarkup(createElement(App)), /Demo data|Good morning|Muscle group/)
  for (const register of [true,false]) {
    const html = renderToStaticMarkup(createElement(AuthForm,{ register }))
    for (const field of register ? ['email','password','confirm'] : ['email','password']) {
      assert.ok(html.includes(`<label for="${field}">`))
      assert.ok(html.includes(`<input id="${field}"`))
    }
  }
})

test('private progress has no sample milestones, account history or reset control', () => {
  const state = { today: new Date(), sessions: [], logs: [], baseline: {}, timezone: 'Asia/Colombo',
    challenge: { start:'2026-01-01',length:100,status:'missing' }, profile: { name:'' } }
  const value = { state, account: { milestones:{} } }
  const html = renderToStaticMarkup(createElement(DemoContext.Provider,{value},createElement(Progress)))
  assert.match(html,/Not assessed/)
  assert.match(html,/No active challenge/)
  assert.doesNotMatch(html,/Reset demo|Alex|Demo training history/)
})

test('saved records map to a full retryable payload without free-text notes', () => {
  const row = { id:'session',scheduled_date:'2026-01-01',title:'Activity',category:'Activity',plan:'rescheduled',
    session_activities:[{id:'a',label:'Walking',variation:'Indoors',sort_order:0}],
    session_logs: [{saved_at:'2026-01-01T23:30:00Z',elapsed_seconds:7,outcome:'partial',
      activity_logs:[{session_activity_id:'a',repetitions:0,elapsed_seconds:null,status:'skipped'}]}] }
  const { sessions, logs } = training.mapSchedule([row])
  const draft = { ...logs[0], review:true, notes:'private' }
  assert.equal(logs[0].elapsedMs,7000)
  assert.equal(logs[0].results.a.result,'0')
  const payload = training.sessionPayload('owner',sessions[0],draft)
  assert.deepEqual(payload.p_results,[{id:'a',status:'skipped',repetitions:0,seconds:null}])
  assert.doesNotMatch(JSON.stringify(payload),/private/)
  assert.throws(()=>training.sessionPayload('owner',sessions[0],{...draft,review:false}))
  draft.results.a.result='3.5'
  assert.throws(()=>training.sessionPayload('owner',sessions[0],draft))
})

test('both muscle maps expose twelve unique groups with nonempty SVG labels', () => {
  for (const page of ['home', 'progress']) {
    const html = render('#/' + page)
    const ids = [...html.matchAll(/id="(?:Front|Back)-([a-zA-Z]+)"/g)].map(match => match[1])
    assert.equal(new Set(ids).size, 12)
    assert.equal(html.match(/<title>[^<]+ · [^<]+<\/title>/g).length, ids.length + 1)
  }
})

test('baseline reminder waits for setup, respects device dismissal and accepts a partial record', async () => {
  const { Home } = await server.ssrLoadModule('/src/pages/Home.tsx')
  const { blankProfile } = await server.ssrLoadModule('/src/data/profile.ts')
  const state = { today: new Date(), sessions: [], logs: [], baseline: {}, profile: blankProfile,
    challenge: { start:'2026-01-01', length:100, status:'active' } }
  const account = { complete: false, userId:'one', milestones:{} }
  const home = () => renderToStaticMarkup(createElement(DemoContext.Provider,
    {value:{state,account}}, createElement(Home,{date:null})))
  globalThis.window = { localStorage: { getItem: key => key.endsWith(':two') ? 'dismissed' : null } }
  assert.doesNotMatch(home(), /Add your baseline/)
  account.complete = true
  assert.match(home(), /Add your baseline/)
  assert.match(home(), /href="#\/onboarding\?baseline"/)
  account.userId = 'two'
  assert.doesNotMatch(home(), /Add your baseline/)
  account.userId = 'one'
  for (const reps of ['', '0', '3']) {
    state.baseline = { push: { variation:'Wall', reps, notes:'' } }
    assert.doesNotMatch(home(), /Add your baseline/)
    assert.match(home(), /Chest · Not assessed/)
  }
})

test('equipment groups use accessible labels and reload previous selections', async () => {
  const { Preferences } = await server.ssrLoadModule('/src/components/Preferences.tsx')
  const profile = { equipment:['bodyweight','dumbbells','other'], otherEquipment:'Roller', days:[], time:'Flexible' }
  const html = renderToStaticMarkup(createElement(Preferences,{step:2,profile}))
  assert.match(html,/Free weights/)
  assert.match(html,/No additional equipment/)
  assert.match(html,/value="Roller"/)
  assert.equal(html.match(/checked=""/g).length,3)
})
