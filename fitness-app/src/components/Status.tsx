import { workoutStatuses } from '../data/workouts'

export function Status({ value }: { value: keyof typeof workoutStatuses }) {
  const { color, label } = workoutStatuses[value]
  return <span className="status"><span className="dot" style={{ background: color }} />{label}</span>
}
