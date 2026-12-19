import assert from 'node:assert/strict'
import test from 'node:test'
import { parseRoute, sessionUrl } from '../src/routes.ts'
import { validatePreview } from '../src/data/preview.ts'

test('empty preview forms give field-specific errors', () => {
  assert.deepEqual(Object.keys(validatePreview(() => '', false)), ['email', 'password'])
  assert.deepEqual(Object.keys(validatePreview(() => '', true)), ['display', 'email', 'password', 'confirm'])
})

test('registration validates the email and confirmation without echoing typed examples', () => {
  const fields = { display: 'Test', email: 'bad@.example', password: 'Example1', confirm: 'Example2' }
  const errors = validatePreview(key => fields[key], true)
  assert.deepEqual(Object.keys(errors), ['email', 'confirm'])
  assert.ok(!JSON.stringify(errors).includes(fields.password))
  fields.email = 'test@example.com'
  fields.confirm = fields.password
  assert.deepEqual(validatePreview(key => fields[key], true), {})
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
