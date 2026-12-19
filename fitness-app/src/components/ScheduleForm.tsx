import { useState } from 'react'
import { choices, lastDate } from '../services/training'
import { useDemo } from '../state/demo'
import { dateKey } from '../data/dates'
import type { Session } from '../data/demoData'

export function ScheduleForm({ session }: { session?: Session }) {
  const { account, state } = useDemo()
  const [keys, setKeys] = useState<string[]>([])
  const [rest, setRest] = useState(false)
  const [date, setDate] = useState(session?.date ?? dateKey(state.today))
  const { challenge } = state
  if (!account || challenge.status !== 'active' || dateKey(state.today) > lastDate(challenge)) return null
  const occupied = state.sessions.some(s => s.date === date)
  return (
    <details className="card schedule-form">
      <summary>{session ? 'Move session' : 'Schedule a session or rest'}</summary>
      <form className="stack" onSubmit={async event => {
        event.preventDefault()
        const details = event.currentTarget.closest('details')
        if (occupied) return
        const saved = session ? await account.move(session.id, date) : await account.schedule(date, rest ? [] : keys)
        if (saved && details) {
          details.open = false
          setKeys([])
          setRest(false)
          if (!session) window.location.hash = '/calendar?date=' + date
        }
      }}>
        <label className="field">Date
          <input type="date" min={challenge.start} max={lastDate(challenge)} required value={date}
            onChange={e => setDate(e.target.value)} />
        </label>
        {occupied && <p className="hint">This date already has a session. Choose an open day.</p>}
        {!session && <>
          <div className="choices">
            <label><input type="checkbox" checked={rest} onChange={e => setRest(e.target.checked)} />Recovery day</label>
          </div>
          {!rest && <fieldset>
            <legend>Choose your activities</legend>
            <div className="choices">
              {choices.map(c => <label key={c.key}><input type="checkbox" checked={keys.includes(c.key)}
                onChange={e => setKeys(e.target.checked ? [...keys,c.key] : keys.filter(k => k !== c.key))} />{c.name}</label>)}
            </div>
          </fieldset>}
        </>}
        <button className="button primary" disabled={occupied || account.busy || (!session && !keys.length && !rest)}>
          {account.busy ? 'Saving…' : session ? 'Save new date' : 'Add to calendar'}
        </button>
      </form>
    </details>
  )
}
