import { CheckIn } from '../components/CheckIn'
import { useState } from 'react'
import { ChallengeProgress } from '../components/ChallengeProgress'
import { CoachCard } from '../components/CoachCard'
import { MuscleMap } from '../components/MuscleMap'
import { WorkoutCard } from '../components/WorkoutCard'
import { WorkoutCalendar } from '../components/WorkoutCalendar'
import { workoutOn } from '../data/workouts'
import { useDemo } from '../state/demo'
import '../styles/home.css'

function BaselineReminder({ userId }: { userId: string }) {
  const key = 'kinetix:baseline-reminder:' + userId
  const [dismissed, setDismissed] = useState(() => {
    try { return window.localStorage.getItem(key) === 'dismissed' }
    catch { return false }
  })

  function dismiss() {
    setDismissed(true)
    try { window.localStorage.setItem(key, 'dismissed') }
    catch { /* Storage can be unavailable in private browsing. */ }
  }

  if (dismissed) return null
  return (
    <aside className="card stack" aria-labelledby="baseline-reminder">
      <h2 id="baseline-reminder">Add your baseline (optional)</h2>
      <p className="subtitle">Recording your comfortable exercise results gives your future coach more context for planning and tracking progress. It can also help personalize the training information shown in your muscle group overview. You can add this whenever you're ready.</p>
      <div className="actions">
        <a className="button primary" href="#/onboarding?baseline">Add baseline</a>
        <button className="button" onClick={dismiss}>Not now</button>
      </div>
    </aside>
  )
}

export function Home({ date }: { date: string | null }) {
  const { state, account } = useDemo()
  const { session } = workoutOn(state, state.today)
  return (
    <div className="stack">
      <ChallengeProgress />
      {session ? <WorkoutCard session={session} /> : (
        <section className="card">
          <h2>No session scheduled today</h2>
          <a className="text-link" href="#/training">See this week</a>
        </section>
      )}
      {account?.complete && Object.keys(state.baseline).length === 0 &&
        <BaselineReminder key={account.userId} userId={account.userId} />}
      <CoachCard />
      <CheckIn />
      <MuscleMap />
      <WorkoutCalendar key={date} mode="week" initialDate={date} />
    </div>
  )
}
