import { calendarDates, dateKey, zonedDate } from './dates.ts'
import type { Schedule } from './workouts.ts'

export function activitySummary(state: Schedule) {
  const { today } = state
  const history = [...state.logs].sort((a, b) => b.savedAt - a.savedAt)
  const currentMonth = dateKey(today).slice(0, 7)
  const dates = history.map(log => dateKey(zonedDate(new Date(log.savedAt), state.timezone)))
  const week = calendarDates(today, 'week').map(date => ({
    date, count: dates.filter(key => key === dateKey(date)).length,
  }))
  const restDays = state.sessions.filter(session =>
    session.plan === 'rest' && session.date >= state.challenge.start && session.date <= dateKey(today)
  ).length
  return {
    history, restDays, week,
    weekCount: week.reduce((sum, day) => sum + day.count, 0),
    monthCount: dates.filter(key => key.startsWith(currentMonth)).length,
    completed: history.filter(log => log.outcome === 'completed').length,
    partial: history.filter(log => log.outcome === 'partial').length,
    skipped: history.filter(log => log.outcome === 'skipped').length,
    recovery: history.filter(log => log.outcome === 'recovery').length,
  }
}
