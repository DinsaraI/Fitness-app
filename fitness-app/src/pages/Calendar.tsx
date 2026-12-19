import { WorkoutCalendar } from '../components/WorkoutCalendar'

export function Calendar({ date }: { date: string | null }) {
  return (
    <div className="stack">
      <h1>Calendar</h1>
      <WorkoutCalendar key={date} mode="month" initialDate={date} />
    </div>
  )
}
