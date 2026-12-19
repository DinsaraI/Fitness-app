import { ScheduleForm } from '../components/ScheduleForm'
import { SessionCard } from '../components/SessionCard'
import { Icon } from '../components/Icon'
import { WorkoutCalendar } from '../components/WorkoutCalendar'
import { challengeDay, sessionStatus } from '../data/workouts'
import { dateKey } from '../data/dates'
import { useDemo } from '../state/demo'
import { sessionUrl } from '../routes'
import '../styles/training.css'

export function Training({ date }: { date: string | null }) {
  const { state, account } = useDemo()
  const today = dateKey(state.today)
  const upcoming = state.sessions.filter(session =>
    session.date > today && ['upcoming', 'inProgress', 'rest', 'rescheduled'].includes(sessionStatus(state, session))
  ).slice(0, 5)
  return (
    <div className="stack">
      <div className="row">
        <h1>Training</h1>
        <span className="eyebrow"><Icon name="flag" size={18} />Day {challengeDay(state)} of {state.challenge.length}</span>
      </div>
      {account ? <ScheduleForm /> : <p className="hint">Example schedule · Sessions and durations are for exploring the demo.</p>}
      {state.draft && <a className="button primary" href={sessionUrl(state.draft.sessionId, 'training')}>
        Return to open draft <Icon name="arrow" size={18} />
      </a>}
      <WorkoutCalendar key={date} mode="week" from="training" initialDate={date} />
      <section className="card">
        <div className="row">
          <h2>Coming up</h2>
          <a className="text-link" href="#/progress">Session history <Icon name="next" size={16} /></a>
        </div>
        {upcoming.map(session => <SessionCard session={session} key={session.id} />)}
        {!upcoming.length && <p className="subtitle">No upcoming sessions.</p>}
      </section>
    </div>
  )
}
