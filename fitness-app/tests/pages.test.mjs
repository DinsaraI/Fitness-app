import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { dateKey } from '../src/data/dates.ts'
import { sessionUrl } from '../src/routes.ts'

// Render the real route tree in memory with the project's own JSX tooling.
let server
let App
before(async () => {
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  App = (await server.ssrLoadModule('/src/App.tsx')).default
})
after(async () => {
  await server?.close()
  delete globalThis.window
})

function render(hash) {
  globalThis.window = { location: { hash } }
  return renderToStaticMarkup(createElement(App))
}

const session = 'session-' + dateKey(new Date())
const pages = [
  ['#/', 'Sign in', 'Welcome back'],
  ['#/register', 'Register', 'Confirm password'],
  ['#/onboarding?fresh', 'Setup', 'Your profile'],
  ['#/home', 'Home', 'Muscle group milestones', 'home'],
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

test('example fields have labels and no native form submission or named credentials', () => {
  for (const hash of ['#/login', '#/register']) {
    const html = render(hash)
    assert.doesNotMatch(html, /<form\b|<input[^>]*\bname=|type="submit"/)
    for (const field of hash === '#/login' ? ['email', 'password'] : ['display', 'email', 'password', 'confirm']) {
      assert.ok(html.includes(`<label for="${field}">`))
      assert.ok(html.includes(`<input id="${field}"`))
    }
  }
})

test('both muscle maps expose twelve unique groups with nonempty SVG labels', () => {
  for (const page of ['home', 'progress']) {
    const html = render('#/' + page)
    const ids = [...html.matchAll(/id="(?:Front|Back)-([a-zA-Z]+)"/g)].map(match => match[1])
    assert.equal(new Set(ids).size, 12)
    assert.equal(html.match(/<title>[^<]+ · [^<]+<\/title>/g).length, ids.length + 1)
  }
})
