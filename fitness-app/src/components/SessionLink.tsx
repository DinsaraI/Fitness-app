import { sessionUrl, type Route } from '../routes'
import type { Session } from '../data/demoData'
import { sessionStatus } from '../data/workouts'
import { useDemo } from '../state/demo'
import { Icon } from './Icon'

export function SessionLink({ session, from, primary = false }: {
  session: Session
  from: Route
  primary?: boolean
}) {
  const { state, account } = useDemo()
  if (!account && session.plan !== 'upcoming') return null
  const status = sessionStatus(state, session)
  const label = ['upcoming','rest','rescheduled'].includes(status) ? 'View session'
    : status === 'inProgress' ? 'Return to session' : 'View summary'

  return (
    <a className={primary ? 'button primary' : 'text-link'} href={sessionUrl(session.id, from)}>
      {label} <Icon name="arrow" size={primary ? 20 : 16} />
    </a>
  )
}
