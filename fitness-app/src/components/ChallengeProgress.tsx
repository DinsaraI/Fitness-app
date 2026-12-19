import { lastDate } from '../services/training'
import { dateKey } from '../data/dates'
import { challengeDay } from '../data/workouts'
import { useDemo } from '../state/demo'
import { Icon } from './Icon'

export function ChallengeProgress({ title }: { title?: string }) {
  const { state } = useDemo()
  const name = state.profile.name.trim()
  const { length } = state.challenge
  const day = challengeDay(state)
  const status = state.challenge.status
  const ended = status === 'completed' || dateKey(state.today) > lastDate(state.challenge)
  const hour = Number(new Intl.DateTimeFormat('en', { timeZone: state.timezone, hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  const greeting = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'

  return (
    <section className="challenge">
      <div className="challenge-heading">
        <h1>{title ?? <>Good {greeting}{name && ', ' + name}<span>.</span></>}</h1>
        <p><Icon name="flag" size={19} /><strong>Day {day}</strong> of {length}</p>
      </div>
      {status === 'missing' ? <p>No active challenge.</p> : day === 0 ? <p>Starts {state.challenge.start}</p>
        : ended && <p>Challenge ended. Your history is still available.</p>}
      <progress value={day} max={length} aria-label="Challenge days elapsed, including recovery days"
        aria-valuetext={`Day ${day} of ${length}`} />
    </section>
  )
}
