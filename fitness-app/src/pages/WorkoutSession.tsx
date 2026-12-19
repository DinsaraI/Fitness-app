import { useRef } from 'react'
import { ActivityRow } from '../components/ActivityRow'
import { Icon } from '../components/Icon'
import { SessionSummary, SavedNotes } from '../components/SessionSummary'
import { Status } from '../components/Status'
import type { Draft, Outcome, Session } from '../data/demoData'
import { localDate } from '../data/dates'
import { sessionStatus } from '../data/workouts'
import { sessionUrl, tabs, type Route } from '../routes'
import { useDemo } from '../state/demo'
import { SessionTimer } from '../components/SessionTimer'
import '../styles/session.css'

function DraftEditor({ session, draft, back }: { session: Session; draft: Draft; back: string }) {
  const { dispatch } = useDemo()
  const dialog = useRef<HTMLDialogElement>(null)
  const sessionId = session.id

  function review(partial = false) {
    dialog.current?.close()
    dispatch({ type: 'review', sessionId, partial, now: Date.now() })
    window.scrollTo(0, 0)
  }

  return (
    <>
      {draft.review ? (
        <SessionSummary session={session} data={draft} />
      ) : (
        <>
          <SessionTimer draft={draft} />
          <section className="card stack">
            <h2>Record activities</h2>
            <p className="hint">Log only what you already did. All fields are optional. Select a status again to undo it.</p>
            {session.activities.map(activity => (
              <ActivityRow key={activity.id} activity={activity}
                value={draft.results[activity.id]}
                change={value => dispatch({ type: 'activity', sessionId, activityId: activity.id, value })} />
            ))}
          </section>
        </>
      )}
      <section className="card stack">
        <h2>{draft.review ? 'Review session' : 'Session notes'}</h2>
        <label className="field">Demo notes (optional)
          <textarea value={draft.notes} maxLength={500} rows={3} placeholder="Use sample details only"
            onChange={e => dispatch({ type: 'notes', sessionId, notes: e.target.value })} />
        </label>
        {draft.review ? (
          <>
            <label className="field">Session outcome
              <select value={draft.outcome}
                onChange={e => dispatch({ type: 'outcome', sessionId, outcome: e.target.value as Outcome })}>
                <option value="completed">Completed</option>
                <option value="partial">Partial / stopped early</option>
                <option value="recovery">Recovery</option>
              </select>
            </label>
            <div className="actions">
              <button className="button" onClick={() => {
                dispatch({ type: 'edit', sessionId })
                window.scrollTo(0, 0)
              }}>Edit activities</button>
              <button className="button primary" onClick={() => {
                dispatch({ type: 'save', sessionId, now: Date.now() })
                window.location.hash = back
              }}>Save session</button>
            </div>
          </>
        ) : <button className="button primary" onClick={() => review()}>Finish and review</button>}
        <button className="button" onClick={() => dialog.current?.showModal()}>End session</button>
      </section>
      <dialog className="card end-session" aria-labelledby="end-title" ref={dialog}>
        <div className="stack">
          <h2 id="end-title">End session?</h2>
          <p>Review a partial session or discard all unsaved entries and timer data for this session.</p>
          <button className="button primary" onClick={() => review(true)}>Review partial results</button>
          <button className="button discard" onClick={() => {
            dialog.current?.close()
            dispatch({ type: 'discard', sessionId })
            window.location.hash = back
          }}>Discard draft</button>
          <button className="button" onClick={() => dialog.current?.close()}>Keep editing</button>
        </div>
      </dialog>
    </>
  )
}

export function WorkoutSession({ id, from }: { id: string; from: Route }) {
  const { state, dispatch } = useDemo()
  const session = state.sessions.find(item => item.id === id)
  const back = '#/' + from + (session && from !== 'progress' ? '?date=' + session.date : '')
  const backLink = <a className="text-link back-link" href={back}><Icon name="previous" size={18} />Back to {tabs[from]}</a>
  if (!session) return (
    <div className="stack">
      {backLink}
      <section className="card">
        <h1>Session unavailable</h1>
        <p className="subtitle">This ID is outside the current demo schedule.</p>
        <a className="text-link" href="#/training">See training schedule</a>
      </section>
    </div>
  )

  const saved = state.logs.find(log => log.sessionId === id)
  const { draft } = state
  return (
    <div className="stack session-page">
      <div className="row">{backLink}<span className="demo-label">Demo session</span></div>
      <div className="card stack">
        <div className="row">
          <p className="hint">{localDate(session.date).toLocaleDateString('en', { dateStyle: 'full' })}</p>
          <Status value={sessionStatus(state, session)} />
        </div>
        <div>
          <h1>{session.title}</h1>
          <p className="subtitle">{session.category}{!saved && session.duration && ' · Example duration ' + session.duration}</p>
        </div>
        {session.plan === 'rest' && <p>Planned recovery counts toward your challenge.</p>}
        {session.plan === 'rescheduled' && <p>This session has moved. Check Training for upcoming dates.</p>}
        {!saved && !draft && session.plan === 'upcoming' && (
          <>
            <ul className="activity-preview">
              {session.activities.map(item => <li key={item.id}>{item.name}<span>{item.variation}</span></li>)}
            </ul>
            <p className="hint">Example activities only. Start a local draft to record any activity or recovery. Refreshing clears demo data.</p>
            <button className="button primary" onClick={() => dispatch({ type: 'start', sessionId: id, now: Date.now() })}>
              Start session <Icon name="arrow" size={18} />
            </button>
          </>
        )}
        {!saved && draft && draft.sessionId !== id && session.plan === 'upcoming' && (
          <a className="button" href={sessionUrl(draft.sessionId, from)}>Return to your open draft</a>
        )}
      </div>
      {saved && <><SessionSummary session={session} data={saved} /><SavedNotes data={saved} /></>}
      {draft?.sessionId === id && <DraftEditor draft={draft} session={session} back={back} />}
    </div>
  )
}
