import { dateKey } from '../data/dates'
import { weekdays } from '../data/profile'

type Props = { week: { date: Date; count: number }[]; today: Date }

export function WeeklyChart({ week, today }: Props) {
  const maximum = Math.max(1, ...week.map(day => day.count))
  return (
    <ul className="weekly-chart" aria-label="Sessions logged each day this week">
      {week.map(({ date, count }, i) => (
        <li key={dateKey(date)} aria-current={dateKey(date) === dateKey(today) ? 'date' : undefined}>
          <strong>{count}</strong>
          <div aria-hidden="true" className="bar-track"><span style={{ height: count / maximum * 100 + '%' }} /></div>
          <span>{weekdays[i]}</span>
        </li>
      ))}
    </ul>
  )
}
