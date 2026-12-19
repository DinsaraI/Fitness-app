import { ChallengeProgress } from '../components/ChallengeProgress'
import { MuscleMap } from '../components/MuscleMap'
import { WeeklyChart } from '../components/WeeklyChart'
import { Status } from '../components/Status'
import { Icon } from '../components/Icon'
import { movements } from '../data/baseline'
import { challengeDay } from '../data/workouts'
import { activitySummary } from '../data/progress'
import { SessionCard } from '../components/SessionCard'
import { useDemo } from '../state/demo'
import '../styles/progress.css'

function BaselineSummary() {
  const { state, dispatch, account } = useDemo()
  const entries = movements.flatMap(({ id, title }) => {
    const entry = state.baseline[id]
    return entry ? [{ id, title, entry }] : []
  })
  return (
    <section className="card">
      <div className="row">
        <h2>Baseline observations</h2>
        <a className="text-link" href="#/onboarding?baseline">Edit baseline</a>
      </div>
      {entries.map(({ id, title, entry }) => (
          <div className="baseline-entry" key={id}>
            <strong>{title} · {entry.variation}</strong>
            <p className="hint">{entry.reps === '' ? 'Reps not recorded' : entry.reps + ' reps'}</p>
            {entry.recordedOn && <p className="hint">Recorded {entry.recordedOn}</p>}
            <p>{entry.notes}</p>
          </div>
      ))}
      {entries.length === 0 ? <p className="subtitle">No observations recorded. This step is optional.</p> :
        <button className="button" onClick={() => {
          if (!window.confirm('Clear all baseline observations?')) return
          if (account) void account.saveSetup(state.profile, {})
          else dispatch({ type: 'clearBaseline' })
        }}>Clear baseline</button>}
    </section>
  )
}

export function Progress() {
  const { state, dispatch, account } = useDemo()
  const stats = activitySummary(state)
  return (
    <div className="stack">
      <ChallengeProgress title="Progress" />
      <section className="card stack" aria-label="Challenge overview">
        <dl className="metrics">
          <div><dt>Days elapsed</dt><dd>{challengeDay(state)}</dd></div>
          <div><dt>Planned rest days</dt><dd>{stats.restDays}</dd></div>
          <div><dt>Sessions logged</dt><dd>{stats.history.length}</dd></div>
        </dl>
        <p className="hint">Recovery days count toward your 100 days. You don’t need a workout every day.</p>
      </section>
      <section className="card stack">
        <h2>Activity summary</h2>
        <div className="activity-totals">
          <p><strong>{stats.weekCount}</strong> logged this week</p>
          <p><strong>{stats.monthCount}</strong> logged this month</p>
        </div>
        <WeeklyChart week={stats.week} today={state.today} />
        <div className="outcomes" aria-label="All session outcomes">
          <span><Status value="completed" /> {stats.completed}</span>
          <span><Status value="partial" /> {stats.partial}</span>
          <span><Status value="recovery" /> {stats.recovery}</span>
          {account && <span><Status value="skipped" /> {stats.skipped}</span>}
          <span><Status value="rest" /> {stats.restDays}</span>
        </div>
        <p className="hint">Totals cover the challenge so far. The chart uses the day you saved each log.</p>
      </section>
      <MuscleMap />
      <section className="card">
        <h2>Session history</h2>
        {!stats.history.length && (
          <>
            <p className="subtitle">Your first saved session will appear here, including partial sessions and recovery.</p>
            <a className="text-link" href="#/training">Open Training <Icon name="next" size={16} /></a>
          </>
        )}
        {stats.history.map(log => {
          const session = state.sessions.find(item => item.id === log.sessionId)
          return session && <SessionCard key={log.sessionId} session={session} log={log} />
        })}
      </section>
      <BaselineSummary />
      {!account && <div className="row">
        <span className="hint">Demo changes last until you refresh.</span>
        <button className="button" onClick={() => {
          if (window.confirm('Replace all changes and any open draft with the original example data?')) {
            dispatch({ type: 'restore' })
            window.scrollTo(0, 0)
          }
        }}>Reset demo data</button>
      </div>}
    </div>
  )
}
