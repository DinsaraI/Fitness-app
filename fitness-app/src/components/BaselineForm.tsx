import { movements, validReps, hasObservation, type Baseline, type Observation } from '../data/baseline'

type Props = {
  privateMode?: boolean
  entries: Baseline
  change: (entries: Baseline) => void
  review: boolean
  edit: () => void
}

export function BaselineForm({ entries, change, review, edit, privateMode }: Props) {
  return (
    <>
      <p className="hint">Only record comfortable practice you remember. No test is needed. Skip any movement or the whole step, including if you feel unwell or have pain.</p>
      {review && <button type="button" className="button" onClick={edit}>Edit observations</button>}
      {movements.map(({ id, title, options }) => {
        const entry = entries[id] ?? { variation: options[0], reps: '', notes: '' }
        function update(patch: Partial<Observation>) {
          change({ ...entries, [id]: { ...entry, ...patch } })
        }
        if (review) return (
          <div className="inset" key={id}>
            <h2>{title}</h2>
            {(privateMode ? !!entries[id] : hasObservation(entry)) ? (
              <>
                <p className="subtitle">{entry.variation} · {entry.reps === '' ? 'Reps not recorded' : entry.reps + ' reps'}</p>
                <p>{entry.notes}</p>
              </>
            ) : <p className="subtitle">Not recorded</p>}
          </div>
        )
        const invalid = !validReps(entry.reps)
        return (
          <fieldset key={id} className="inset fields" aria-label={title}>
            <div className="row">
              <h2>{title}</h2>
              <button type="button" className="text-link" aria-label={`Skip ${title}`}
                onClick={() => {
                  const next = { ...entries }
                  delete next[id]
                  change(next)
                }}>Not tested / skip</button>
            </div>
            <label className="field">Variation
              <select value={entry.variation} onChange={e => update({ variation: e.target.value })}>
                {options.map(option => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="field">Comfortable reps (optional)
              <input inputMode="numeric" value={entry.reps} placeholder="Not recorded"
                aria-invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined}
                onChange={e => update({ reps: e.target.value })} />
              {invalid && <span className="error" id={id + '-error'}>Use a non-negative whole number or leave blank.</span>}
            </label>
            {privateMode ? <label className="field">
              <span><input type="checkbox" checked={!!entries[id]} onChange={e => {
                const next = { ...entries }
                if (e.target.checked) next[id] = entry
                else delete next[id]
                change(next)
              }} /> Record this variation</span>
            </label> : <label className="field">Practice notes (optional)
              <input maxLength={200} value={entry.notes} placeholder="Example notes about comfort"
                onChange={e => update({ notes: e.target.value })} />
            </label>}
          </fieldset>
        )
      })}
      <button type="button" className="button" onClick={() => change({})}>Clear all observations</button>
    </>
  )
}
