import { Icon } from '../components/Icon'
import { tabs } from '../routes'

export function ComingSoon() {
  return (
    <section className="card coming-soon">
      <Icon name="coach" size={40} />
      <h1>{tabs.coach}</h1>
      <p className="subtitle">Coming in a later phase</p>
      <a className="button" href="#/home">Back to Home</a>
    </section>
  )
}
