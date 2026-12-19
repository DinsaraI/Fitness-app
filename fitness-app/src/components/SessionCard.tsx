import { localDate, zonedDate } from '../data/dates'
import type { Log, Session } from '../data/demoData'
import { sessionStatus } from '../data/workouts'
import { sessionUrl } from '../routes'
import { useDemo } from '../state/demo'
import { Icon } from './Icon'
import { Status } from './Status'

const plannedDate = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short' })
const loggedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

export function SessionCard({ session, log }: { session: Session; log?: Log }) {
  const { state, account } = useDemo()
  const status = sessionStatus(state, session)
  const details = (
    <>
      <div>
        <p className="hint">
          {log ? loggedDate.format(zonedDate(new Date(log.savedAt), state.timezone)) : plannedDate.format(localDate(session.date))}
          {' · '}{session.category}
        </p>
        <h3>{session.title}</h3>
        {!log && session.duration && <p className="hint">Example duration {session.duration}</p>}
        {log && session.activities.map(item => {
          const entry = log.results[item.id]
          const result = account ? [entry?.result && entry.result + ' reps', entry?.seconds && entry.seconds + ' seconds'].filter(Boolean).join(' · ') : entry?.result
          return result ? (
            <p className="hint" key={item.id}>{item.name} ({item.variation}) · {result}</p>
          ) : null
        })}
      </div>
      <Status value={status} />
    </>
  )

  if (!account && (status === 'rest' || status === 'rescheduled')) return <div className="session-row">{details}</div>

  return (
    <a className="session-row" href={sessionUrl(session.id, log ? 'progress' : 'training')}>
      {details}
      <Icon name="next" size={18} />
    </a>
  )
}
