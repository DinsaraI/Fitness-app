import { useEffect, useRef, useState } from 'react'
import { useDemo } from '../state/demo'
import { groupMilestone, milestones, unrecorded, muscles, type MuscleId } from '../data/muscles'
import { Icon } from './Icon'
import { MuscleFigure } from './MuscleFigure'
import '../styles/muscles.css'

function MuscleDetails({ id, onClose }: { id: MuscleId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const muscle = muscles[id]
  const { account } = useDemo()
  const milestone = groupMilestone(id, account?.milestones)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="card muscle-details" aria-labelledby="muscle-title"
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}>
      <div>
        <button className="close-details" aria-label="Close details" onClick={() => dialog.current?.close()}>
          <Icon name="close" />
        </button>
        <h2 id="muscle-title">{muscle.name}</h2>
        <p className="milestone"><span className="dot" style={{ background: milestone.color }} />{milestone.label}</p>
        {!account && <><h3>Demo training history</h3>
        <dl>
          <div><dt>Sessions logged</dt><dd>{muscle.sessions}</dd></div>
          <div><dt>Latest session</dt><dd>{muscle.lastSession}</dd></div>
        </dl></>}
        <p className="subtitle">Levels describe recorded training experience. They don’t measure muscle strength or compare you with others.</p>
      </div>
    </dialog>
  )
}

function MuscleList({ onSelect }: { onSelect: (id: MuscleId) => void }) {
  const { account } = useDemo()
  return (
    <ul className="muscle-list" aria-label="Muscle group levels">
      {(Object.keys(muscles) as MuscleId[]).map(id => {
        const { name } = muscles[id]
        const { color, label } = groupMilestone(id, account?.milestones)
        return (
          <li key={id}>
            <button onClick={() => onSelect(id)} aria-haspopup="dialog">
              <span className="dot" style={{ background: color }} />
              <span>{name}</span>
              <span className="level">{label}</span>
              <Icon name="next" size={16} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function MuscleMap() {
  const { account } = useDemo()
  const [listView, setListView] = useState(false)
  const [selected, setSelected] = useState<MuscleId | null>(null)

  return (
    <section className={`card training-progress ${listView ? 'show-list' : ''}`} aria-labelledby="progress-title">
      <div className="map-intro">
        <h2 id="progress-title">Training progress</h2>
        <p className="subtitle">Muscle group levels</p>
      </div>
      <button className="button switch-view" onClick={() => setListView(!listView)}>
        <Icon name={listView ? 'profile' : 'list'} size={18} />
        {listView ? 'Map view' : 'List view'}
      </button>
      {listView ? <MuscleList onSelect={setSelected} /> : (
        <>
          <div className="figures">
            <MuscleFigure view="Front" onSelect={setSelected} />
            <MuscleFigure view="Back" onSelect={setSelected} />
          </div>
          <ul className="milestone-key" aria-label="Muscle group levels">
            {(account ? [unrecorded, ...Object.values(milestones)] : Object.values(milestones)).map(({ label, color }) => (
              <li className="milestone" key={label}>
                <span className="dot" style={{ background: color }} />{label}
              </li>
            ))}
          </ul>
        </>
      )}
      {selected && <MuscleDetails id={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}
