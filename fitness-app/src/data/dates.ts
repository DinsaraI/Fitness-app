// Work at local noon so DST changes and UTC offsets don't move a date.
export function localDate(key: string) {
  return new Date(key + 'T12:00:00')
}

export function zonedDate(instant: Date, timezone?: string) {
  if (!timezone) return addDays(instant, 0)
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(instant)
  const get = (key: string) => parts.find(p => p.type === key)?.value
  return localDate([get('year'), get('month'), get('day')].join('-'))
}

export function addDays(date: Date, offset: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12)
}

export function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function monthStart(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12)
}

export function mondayIndex(date: Date) {
  return (date.getDay() + 6) % 7
}

export function calendarDates(selected: Date, mode: 'week' | 'month') {
  const week = mode === 'week'
  const start = week ? addDays(selected, -mondayIndex(selected)) : monthStart(selected)
  const length = week ? 7 : addDays(monthStart(selected, 1), -1).getDate()
  return Array.from({ length }, (_, i) => addDays(start, i))
}

export function calendarSelection(key: string | null, mode: 'week' | 'month', today: Date) {
  if (!key || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(key)) return today
  const candidate = localDate(key)
  if (dateKey(candidate) !== key) return today
  if (mode === 'week' && !calendarDates(today, 'week').some(day => dateKey(day) === key)) return today
  return candidate
}
