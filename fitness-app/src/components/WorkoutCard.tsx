import type { Session } from '../data/demoData'
import { Icon } from './Icon'
import { sessionStatus } from '../data/workouts'
import { useDemo } from '../state/demo'
import { SessionLink } from './SessionLink'
import { formatDuration } from '../state/sessions'

const headings = {
  upcoming: 'Today’s workout',
  rest: 'Planned recovery',
  completed: 'Workout completed',
  rescheduled: 'Workout rescheduled',
  unscheduled: 'Unscheduled',
  inProgress: 'In progress',
  partial: 'Partial session logged',
  skipped: 'Session skipped',
  recovery: 'Recovery logged',
}

export function WorkoutCard({ session }: { session: Session }) {
  const { state, account } = useDemo()
  const { title, focus } = session
  const saved = state.logs.find(log => log.sessionId === session.id)
  const duration = saved ? (saved.elapsedMs ? formatDuration(saved.elapsedMs) : null) : session.duration
  const status = sessionStatus(state, session)

  return (
    <section className="card workout" aria-labelledby="workout-heading">
      <h2 id="workout-heading"><Icon name="training" size={21} />{headings[status]}</h2>
      <p className="session-title">{title}</p>
      {(duration || focus) && (
        <div className="session-stats">
          {duration && <span><Icon name="clock" size={17} />{duration}</span>}
          {focus && <span><Icon name="layers" size={17} />{focus}</span>}
        </div>
      )}
      {!account && <p className="hint example-label">{saved ? 'Saved demo session' : 'Example schedule'}</p>}
      <SessionLink session={session} from="home" primary />
    </section>
  )
}
