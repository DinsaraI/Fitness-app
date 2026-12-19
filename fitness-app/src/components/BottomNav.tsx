import { tabs, type Route } from '../routes'
import { Icon } from './Icon'
import '../styles/navigation.css'

export function BottomNav({ active }: { active: Route }) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      <div className="shell tabs">
        {(Object.keys(tabs) as Route[]).map((route) => (
          <a key={route} href={`#/${route}`} aria-current={active === route ? 'page' : undefined}>
            <Icon name={route} size={route === 'coach' ? 27 : 24} />
            {tabs[route]}
          </a>
        ))}
      </div>
    </nav>
  )
}
