import assert from 'node:assert/strict'
import test from 'node:test'
import { addDays, calendarDates, calendarSelection, dateKey, mondayIndex, monthStart } from '../src/data/dates.ts'

test('session returns retain the chosen date and keep weekly previews in the current week', () => {
  const today = new Date(2026, 11, 30)
  assert.equal(dateKey(calendarSelection('2027-01-02', 'week', today)), '2027-01-02')
  assert.equal(dateKey(calendarSelection('2027-01-10', 'month', today)), '2027-01-10')
  assert.equal(calendarSelection('2027-01-10', 'week', today), today)
  assert.equal(calendarSelection('2027-02-29', 'month', today), today)
  assert.equal(calendarSelection('invalid', 'month', today), today)
})

test('weeks run Monday to Sunday across a year boundary', () => {
  const dates = calendarDates(new Date(2027, 0, 1), 'week')
  assert.equal(dates.length, 7)
  assert.equal(dateKey(dates[0]), '2026-12-28')
  assert.equal(dateKey(dates.at(-1)), '2027-01-03')
  assert.deepEqual(dates.map(mondayIndex), [0, 1, 2, 3, 4, 5, 6])
})

test('months contain the correct dates for leap and non-leap years', () => {
  for (const [year, month, length] of [[2024, 1, 29], [2025, 1, 28], [2026, 3, 30], [2026, 11, 31]]) {
    const dates = calendarDates(new Date(year, month, 15), 'month')
    assert.equal(dates.length, length)
    assert.equal(dates[0].getDate(), 1)
    assert.equal(dates.at(-1).getDate(), length)
    assert.equal(dates.at(-1).getMonth(), month)
  }
})

test('month navigation starts on the first even from the 31st', () => {
  assert.equal(dateKey(monthStart(new Date(2026, 0, 31), 1)), '2026-02-01')
  assert.equal(dateKey(monthStart(new Date(2026, 0, 31), -1)), '2025-12-01')
  assert.equal(dateKey(monthStart(new Date(2026, 11, 31), 1)), '2027-01-01')
})

test('date keys use local days across midnight and clock changes', () => {
  assert.equal(dateKey(addDays(new Date(2026, 2, 7, 23, 59), 1)), '2026-03-08')
  assert.equal(dateKey(addDays(new Date(2026, 10, 1, 0, 1), -1)), '2026-10-31')
})
