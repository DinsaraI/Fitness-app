import { equipmentGroups, equipmentLabels } from '../data/equipment'
import { experience, goals, weekdays, timeOptions, type Profile } from '../data/profile'

type Options = {
  label: string
  options: readonly string[]
  selected: string[]
  onChange: (values: string[]) => void
  single?: boolean
  labels?: Record<string, string>
}

function Choices({ label, options, selected, onChange, single, labels }: Options) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="choices">
        {options.map(value => {
          const active = selected.includes(value)
          return (
            <label key={value}>
              <input type={single ? 'radio' : 'checkbox'} name={single ? 'experience' : undefined}
                checked={active} onChange={() => onChange(single ? [value] : active
                  ? selected.filter(item => item !== value) : [...selected, value])} />
              {labels?.[value] ?? value}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

type Props = {
  step: number
  profile: Profile
  patch: (changes: Partial<Profile>) => void
  edit: (step: number) => void
}

export function Preferences({ step, profile: p, patch, edit }: Props) {
  if (step === 0) return (
    <>
      <label className="field">Display name (optional)
        <input value={p.name} maxLength={40} autoComplete="off" placeholder="Nickname"
          onChange={e => patch({ name: e.target.value })} />
      </label>
      <Choices label="Exercise experience" options={experience} selected={[p.experience]}
        single onChange={([value]) => patch({ experience: value })} />
    </>
  )
  if (step === 1) return (
    <>
      <Choices label="Choose one or more goals" options={goals} selected={p.goals}
        onChange={next => patch({ goals: next, priority: next.includes(p.priority) ? p.priority : '' })} />
      {!!p.goals.length && (
        <label className="field">Preferred priority
          <select value={p.priority} onChange={e => patch({ priority: e.target.value })}>
            <option value="">No preference</option>
            {p.goals.map(goal => <option key={goal}>{goal}</option>)}
          </select>
        </label>
      )}
    </>
  )
  if (step === 2) return (
    <>
      <section className="stack inset" aria-label="Equipment available">
        <h2>Equipment available</h2>
        {Object.entries(equipmentGroups).map(([group, items]) => (
          <Choices key={group} label={group} options={Object.keys(items)} labels={equipmentLabels}
            selected={p.equipment} onChange={equipment => patch({ equipment,
              otherEquipment: equipment.includes('other') ? p.otherEquipment : '',
            })} />
        ))}
        {p.equipment.includes('other') && <label className="field">Other equipment (optional)
          <input maxLength={80} value={p.otherEquipment ?? ''}
            onChange={e => patch({ otherEquipment: e.target.value })} />
        </label>}
      </section>
      <Choices label="Preferred days" options={weekdays} selected={p.days} onChange={days => patch({ days })} />
      <p className="hint">Leave days blank for a flexible schedule. Rest days count too.</p>
      <label className="field">Time available per session
        <select value={p.time} onChange={e => patch({ time: e.target.value })}>
          {timeOptions.map(time =>
            <option key={time}>{time}</option>)}
        </select>
      </label>
      <label className="field">Preferred activities (optional)
        <input value={p.activities} maxLength={120} onChange={e => patch({ activities: e.target.value })} />
      </label>
      <label className="field">Activities to avoid (optional)
        <input value={p.dislikes} maxLength={120} onChange={e => patch({ dislikes: e.target.value })} />
      </label>
    </>
  )
  const sections = [
    { title: 'Profile', values: [p.name.trim(), p.experience] },
    { title: 'Goals', values: [...p.goals, p.priority && 'Priority — ' + p.priority] },
    { title: 'Preferences', values: [
      p.equipment.map(id => id === 'other' && p.otherEquipment?.trim() ? p.otherEquipment.trim() : equipmentLabels[id]).join(', '), p.days.join(', ') || 'Flexible days', p.time === 'Flexible' ? 'Flexible timing' : p.time,
      p.activities && 'Preferred — ' + p.activities, p.dislikes && 'Avoid — ' + p.dislikes,
    ] },
  ]
  return sections.map(({ title, values }, index) => (
    <div className="inset" key={title}>
      <div className="row">
        <h2>{title}</h2>
        <button type="button" className="text-link" aria-label={`Edit ${title}`} onClick={() => edit(index)}>Edit</button>
      </div>
      {values.filter(Boolean).map((value, i) => <p className="subtitle" key={i}>{value}</p>)}
    </div>
  ))
}
