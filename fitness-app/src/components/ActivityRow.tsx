import { useDemo } from '../state/demo'
import { validReps } from '../data/baseline'
import type { Activity, Result } from '../data/demoData'

const emptyResult: Result = { status: 'unmarked', result: '', notes: '' }

type Props = {
  activity: Activity
  value?: Result
  change: (value: Result) => void
}

export function ActivityRow({ activity, value = emptyResult, change }: Props) {
  const { account } = useDemo()
  function toggle(status: 'completed' | 'skipped') {
    change({ ...value, status: value.status === status ? 'unmarked' : status })
  }

  return (
    <fieldset className="activity-row fields" aria-label={activity.name}>
      <div className="row">
        <div>
          <h3>{activity.name}</h3>
          <p className="hint">{activity.variation}</p>
        </div>
        <div className="actions">
          <button type="button" className="button" aria-pressed={value.status === 'completed'}
            onClick={() => toggle('completed')}>Completed</button>
          <button type="button" className="button" aria-pressed={value.status === 'skipped'}
            onClick={() => toggle('skipped')}>Skipped</button>
        </div>
      </div>
      <div className="result-fields">
        {account ? (['result', 'seconds'] as const).map(key => (
          <label className="field" key={key}>{key === 'result' ? 'Repetitions' : 'Seconds'} (optional)
            <input inputMode="numeric" value={value[key] ?? ''} aria-invalid={!validReps(value[key] ?? '')}
              onChange={e => change({ ...value, [key]: e.target.value })} />
            {!validReps(value[key] ?? '') && <span className="error">Use a whole number or leave blank.</span>}
          </label>
        )) : <>
        <label className="field">Result (optional)
          <input value={value.result} maxLength={80} placeholder="Reps or time recorded"
            onChange={e => change({ ...value, result: e.target.value })} />
        </label>
        <label className="field">Notes (optional)
          <input value={value.notes} maxLength={240} placeholder="Add a demo note"
            onChange={e => change({ ...value, notes: e.target.value })} />
        </label>
        </>}
      </div>
      {(value.result || value.seconds || value.notes || value.status !== 'unmarked') &&
        <button className="text-link clear-entry" onClick={() => change(emptyResult)}>Clear entry</button>}
    </fieldset>
  )
}
