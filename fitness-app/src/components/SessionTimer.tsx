import { useEffect, useState } from 'react'
import type { Draft } from '../data/demoData'
import { useDemo } from '../state/demo'
import { elapsed, formatDuration } from '../state/sessions'
import { Icon } from './Icon'

export function SessionTimer({ draft }: { draft: Draft }) {
  const { dispatch } = useDemo()
  const { sessionId, runningSince } = draft
  const [now, setNow] = useState(Date.now)
  const running = runningSince !== null

  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(interval)
  }, [running])

  return (
    <section className="card row timer">
      <div>
        <h2 className="eyebrow"><Icon name="clock" size={18} />{running ? 'Timer running' : 'Timer paused'}</h2>
        <p role="timer" className="elapsed">{formatDuration(elapsed(draft, now))}</p>
        <p className="hint">Optional · Keeps its state across tabs in the app.</p>
      </div>
      <div className="actions">
        <button className="button" onClick={() => dispatch({ type: 'reset', sessionId, now: Date.now() })}>Reset</button>
        <button className="button primary" onClick={() => dispatch({
          type: running ? 'pause' : 'resume', sessionId, now: Date.now(),
        })}>{running ? 'Pause' : draft.elapsedMs ? 'Resume' : 'Start timer'}</button>
      </div>
    </section>
  )
}
