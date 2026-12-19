import { useState } from 'react'
import type { RecordData, Session } from '../data/demoData'
import { formatDuration } from '../state/sessions'
import { useDemo } from '../state/demo'

export function SessionSummary({ session, data }: { session: Session; data: RecordData }) {
  const { account } = useDemo()
  return (
    <section className="card stack">
      <div className="row">
        <h2>Activity summary</h2>
        <span className="hint">Elapsed {formatDuration(data.elapsedMs)}</span>
      </div>
      {session.activities.map(activity => {
        const entry = data.results[activity.id]
        return (
          <div className="summary-row" key={activity.id}>
            <div className="row">
              <h3>{activity.name}</h3>
              <span className="hint">{entry?.status === 'completed' ? 'Completed' : entry?.status === 'skipped' ? 'Skipped' : 'Not marked'}</span>
            </div>
            <p className="subtitle">{activity.variation}{entry?.result && ' · ' + entry.result + (account ? ' reps' : '')}{entry?.seconds && ' · ' + entry.seconds + ' seconds'}</p>
            {entry?.notes && <p>{entry.notes}</p>}
          </div>
        )
      })}
    </section>
  )
}

export function SavedNotes({ data }: { data: RecordData }) {
  const { dispatch } = useDemo()
  const [editing, setEditing] = useState(false)
  const [notes, setNotes] = useState(data.notes)
  return (
    <section className="card stack">
      <div className="row">
        <h2>Session notes</h2>
        {!editing && <button className="text-link" onClick={() => setEditing(true)}>Edit notes</button>}
      </div>
      {editing ? (
        <>
          <textarea aria-label="Session notes" value={notes} rows={3} maxLength={500} onChange={e => setNotes(e.target.value)} />
          <div className="actions">
            <button className="button" onClick={() => { setNotes(data.notes); setEditing(false) }}>Cancel</button>
            <button className="button primary" onClick={() => {
              dispatch({ type: 'editNotes', sessionId: data.sessionId, notes })
              setEditing(false)
            }}>Save notes</button>
          </div>
        </>
      ) : <p className="note-text">{data.notes || 'No notes recorded.'}</p>}
    </section>
  )
}
