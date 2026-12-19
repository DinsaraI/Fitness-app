import { useState } from 'react'
import { calendarDates, calendarSelection, dateKey, mondayIndex, monthStart } from '../data/dates'
import { weekdays } from '../data/profile'
import { workoutOn, workoutStatuses } from '../data/workouts'
import { Icon } from './Icon'
import { useDemo } from '../state/demo'
import type { Route } from '../routes'
import { SessionLink } from './SessionLink'
import { formatDuration } from '../state/sessions'
import { Status } from './Status'
import '../styles/calendar.css'

const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
const dayLabel = new Intl.DateTimeFormat('en', { dateStyle: 'full' })
const shortLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' })

function DayDetails({ date, from }: { date: Date; from: Route }) {
  const { state, account } = useDemo()
  const { title, status, session } = workoutOn(state, date)
  const log = state.logs.find(item => item.sessionId === session?.id)
  return (
    <div className="day-details" aria-live="polite" aria-atomic="true">
      <div>
        <p className="selected-date">
          {dateKey(date) === dateKey(state.today) && 'Today · '}{shortLabel.format(date)}
        </p>
        <h3>{title}</h3>
        {session && (account || session.plan === 'upcoming') && <>
          <p className="hint">
            {session.category}{log ? ' · Elapsed ' + formatDuration(log.elapsedMs) : session.duration && ' · Example duration ' + session.duration}
          </p>
          <SessionLink session={session} from={from} />
        </>}
        {status === 'rest' && <p className="hint">Recovery counts toward your challenge.</p>}
        {status === 'rescheduled' && <p className="hint">This session moved to a different day.</p>}
      </div>
      <Status value={status} />
    </div>
  )
}

type CalendarProps = { mode: 'week' | 'month'; from?: Route; initialDate: string | null }

export function WorkoutCalendar({ mode, from = mode === 'week' ? 'home' : 'calendar', initialDate }: CalendarProps) {
  const { state } = useDemo()
  const { today } = state
  const [selection, setSelection] = useState(initialDate)
  const selected = calendarSelection(selection, mode, today)
  const days = calendarDates(selected, mode).map(date => ({
    date, status: workoutStatuses[workoutOn(state, date).status],
  }))
  const legend = Object.values(workoutStatuses).filter(status => days.some(day => day.status === status))

  function changeMonth(offset: number) {
    const first = monthStart(selected, offset)
    setSelection(+first === +monthStart(today) ? null : dateKey(first))
  }

  return (
    <section className={`card calendar ${mode}`} aria-labelledby="calendar-heading">
      <div className="calendar-bar">
        {mode === 'week' ? (
          <>
            <h2 id="calendar-heading">This week</h2>
            <a className="calendar-link" href={`#/calendar?date=${dateKey(selected)}`}>
              Full calendar <Icon name="next" size={16} />
            </a>
          </>
        ) : (
          <>
            <h2 id="calendar-heading" aria-live="polite">{monthLabel.format(selected)}</h2>
            <button aria-label="Previous month" onClick={() => changeMonth(-1)}>
              <Icon name="previous" size={20} />
            </button>
            <button aria-label="Next month" onClick={() => changeMonth(1)}>
              <Icon name="next" size={20} />
            </button>
          </>
        )}
      </div>
      <div className="date-grid">
        {weekdays.map(day => <span aria-hidden="true" key={day}>{day}</span>)}
        {days.map(({ date, status }, i) => {
          const key = dateKey(date)
          return (
            <button key={key} className="calendar-date"
              style={i === 0 ? { gridColumnStart: mondayIndex(date) + 1 } : undefined}
              aria-current={key === dateKey(today) ? 'date' : undefined}
              aria-pressed={key === dateKey(selected)}
              aria-label={`${dayLabel.format(date)}, ${status.label}`}
              onClick={() => setSelection(key)}>
              <span className="date-number">{date.getDate()}</span>
              <span className="dot" style={{ background: status.color }} />
            </button>
          )
        })}
      </div>
      <DayDetails date={selected} from={from} />
      <ul className="status-key" aria-label="Workout status">
        {legend.map(({ label, color }) => (
          <li key={label} className="status">
            <span className="dot" style={{ background: color }} />{label}
          </li>
        ))}
      </ul>
      {mode === 'month' && dateKey(selected) !== dateKey(today) && (
        <button className="button today-button" onClick={() => setSelection(null)}>
          <Icon name="calendar" size={18} />Back to today
        </button>
      )}
    </section>
  )
}
