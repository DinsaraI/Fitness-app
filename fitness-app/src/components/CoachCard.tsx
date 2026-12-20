import { Icon } from './Icon'

function SoundWave() {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 88" className="wave" fill="none" stroke="currentColor">
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} opacity={0.2 + i / 40} strokeWidth="0.9"
          d={`M0 44 Q40 ${40 + i} 70 44
            C105 ${46 - i * 2} 119 ${93 - 5 * i} 160 44
            S202 ${-12 + 8 * i} 235 44
            S286 ${32 - i} 340 46`} />
      ))}
    </svg>
  )
}

export function CoachCard() {
  return (
    <a className="card coach-card" href="#/coach">
      <span className="coach-icon"><Icon name="coach" size={28} /></span>
      <div>
        <h2>AI Coach</h2>
        <p className="subtitle">Mock coach · Review your week</p>
      </div>
      <SoundWave />
      <Icon name="next" size={20} />
    </a>
  )
}
