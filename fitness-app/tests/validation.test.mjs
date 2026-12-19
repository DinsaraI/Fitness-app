import assert from 'node:assert/strict'
import test from 'node:test'
import { parseRoute, sessionUrl } from '../src/routes.ts'
import { validateCredentials } from '../src/data/preview.ts'

test('empty account forms give field-specific errors', () => {
  assert.deepEqual(Object.keys(validateCredentials(() => '', false)), ['email', 'password'])
  assert.deepEqual(Object.keys(validateCredentials(() => '', true)), ['email', 'password', 'confirm'])
})

test('registration validates the email and confirmation without echoing typed examples', () => {
  const fields = { email: 'bad@.example', password: 'Example1', confirm: 'Example2' }
  const errors = validateCredentials(key => fields[key], true)
  assert.deepEqual(Object.keys(errors), ['email', 'confirm'])
  assert.ok(!JSON.stringify(errors).includes(fields.password))
  fields.email = 'test@example.com'
  fields.confirm = fields.password
  assert.deepEqual(validateCredentials(key => fields[key], true), {})
})

test('unknown routes never resolve to an unrelated page or valid session', () => {
  for (const path of ['#/home/extra', '#/session', '#/training/session/123/extra', '#/toString']) {
    assert.equal(parseRoute(path).page, 'missing')
  }
  assert.equal(parseRoute('').page, 'login')
  assert.equal(parseRoute('#/training/').page, 'training')
  assert.equal(parseRoute('#/training/session/bad?from=unknown').from, 'training')
  assert.equal(parseRoute(sessionUrl('session-2026-01-01', 'calendar')).from, 'calendar')
})

test('Supabase confirmation callbacks are held at the account screen until initialization', () => {
  for (const hash of ['#access_token=example&type=signup','#error=access_denied&error_code=otp_expired']) {
    assert.equal(parseRoute(hash).page,'login')
  }
})
