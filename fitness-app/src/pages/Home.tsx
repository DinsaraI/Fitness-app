import { ChallengeProgress } from '../components/ChallengeProgress'
import { CoachCard } from '../components/CoachCard'
import { MuscleMap } from '../components/MuscleMap'
import { WorkoutCard } from '../components/WorkoutCard'
import { WorkoutCalendar } from '../components/WorkoutCalendar'
import { workoutOn } from '../data/workouts'
import { useDemo } from '../state/demo'
import '../styles/home.css'

export function Home({ date }: { date: string | null }) {
  const { state } = useDemo()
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
      <CoachCard />
      <MuscleMap />
      <WorkoutCalendar key={date} mode="week" initialDate={date} />
    </div>
  )
}
