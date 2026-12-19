import { ScheduleForm } from '../components/ScheduleForm'
import { validReps } from '../data/baseline'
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
  const { dispatch, account } = useDemo()
  const dialog = useRef<HTMLDialogElement>(null)
  const sessionId = session.id
  const rest = session.plan === 'rest'
  const invalid = account && Object.values(draft.results).some(e => !validReps(e.result) || !validReps(e.seconds ?? ''))

  function review(partial = false) {
    dialog.current?.close()
    if (invalid) return
    dispatch({ type: 'review', sessionId, partial: partial && !rest, now: Date.now() })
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
            <h2>{rest ? 'Planned recovery' : 'Record activities'}</h2>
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
        <h2>{draft.review ? 'Review session' : account ? 'Unsaved draft' : 'Session notes'}</h2>
        {account ? <p className="hint">Your draft stays in this tab until saved. Closing or refreshing loses unsaved changes.</p> :
        <label className="field">Demo notes (optional)
          <textarea value={draft.notes} maxLength={500} rows={3} placeholder="Use sample details only"
            onChange={e => dispatch({ type: 'notes', sessionId, notes: e.target.value })} />
        </label>}
        {invalid && <p className="error" role="alert">Check the highlighted entries before reviewing.</p>}
        {draft.review ? (
          <>
            <label className="field">Session outcome
              <select value={draft.outcome}
                onChange={e => dispatch({ type: 'outcome', sessionId, outcome: e.target.value as Outcome })}>
                {!rest && <><option value="completed">Completed</option>
                <option value="partial">Partial / stopped early</option></>}
                {account && <option value="skipped">Skipped</option>}
                <option value="recovery">Recovery</option>
              </select>
            </label>
            <div className="actions">
              <button className="button" onClick={() => {
                dispatch({ type: 'edit', sessionId })
                window.scrollTo(0, 0)
              }}>Edit activities</button>
              <button className="button primary" disabled={account?.busy} onClick={async () => {
                if (account) {
                  if (!await account.saveDraft(draft)) return
                } else dispatch({ type: 'save', sessionId, now: Date.now() })
                window.location.hash = back
              }}>{account?.busy ? 'Saving…' : 'Save session'}</button>
            </div>
          </>
        ) : <button className="button primary" onClick={() => review()}>Finish and review</button>}
        <button className="button" onClick={() => dialog.current?.showModal()}>End session</button>
      </section>
      <dialog className="card end-session" aria-labelledby="end-title" ref={dialog}>
        <div className="stack">
          <h2 id="end-title">End session?</h2>
          <p>Review a partial session or discard all unsaved entries and timer data for this session.</p>
          {!rest && <button className="button primary" onClick={() => review(true)}>Review partial results</button>}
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
  const { state, dispatch, account } = useDemo()
  const session = state.sessions.find(item => item.id === id)
  const back = '#/' + from + (session && from !== 'progress' ? '?date=' + session.date : '')
  const backLink = <a className="text-link back-link" href={back}><Icon name="previous" size={18} />Back to {tabs[from]}</a>
  if (!session) return (
    <div className="stack">
      {backLink}
      <section className="card">
        <h1>Session unavailable</h1>
        <p className="subtitle">This session could not be found in your schedule.</p>
        <a className="text-link" href="#/training">See training schedule</a>
      </section>
    </div>
  )

  const saved = state.logs.find(log => log.sessionId === id)
  const { draft } = state
  return (
    <div className="stack session-page">
      <div className="row">{backLink}{!account && <span className="demo-label">Demo session</span>}</div>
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
        {!saved && !draft && (account || session.plan === 'upcoming') && (
          <>
            <ul className="activity-preview">
              {session.activities.map(item => <li key={item.id}>{item.name}<span>{item.variation}</span></li>)}
            </ul>
            <p className="hint">{account ? 'Record your own activity or recovery. Save after reviewing.' : 'Example activities only. Start a local draft to record any activity or recovery. Refreshing clears demo data.'}</p>
            <button className="button primary" onClick={() => dispatch({ type: 'start', sessionId: id, now: Date.now() })}>
              Start session <Icon name="arrow" size={18} />
            </button>
          </>
        )}
        {!saved && draft && draft.sessionId !== id && (account || session.plan === 'upcoming') && (
          <a className="button" href={sessionUrl(draft.sessionId, from)}>Return to your open draft</a>
        )}
      </div>
      {!draft && account && <ScheduleForm session={session} />}
      {saved && draft?.sessionId !== id && <>
        <SessionSummary session={session} data={saved} />
        {account ? <button className="button" disabled={!!draft} onClick={() => dispatch({ type: 'correct', sessionId: id })}>
          Correct saved session
        </button> : <SavedNotes data={saved} />}
      </>}
      {draft?.sessionId === id && <DraftEditor draft={draft} session={session} back={back} />}
    </div>
  )
}
