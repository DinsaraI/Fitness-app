import { useContext } from 'react'
import { CoachMemory } from '../state/coach'
import { useDemo } from '../state/demo'
import { dateKey } from '../data/dates'
import { replies } from '../../supabase/functions/_shared/ai/coach'
import '../styles/coach.css'

const fields = [
  ['time','Time available',['No time','Under 15 minutes','15–30 minutes','More than 30 minutes']],
  ['energy','Readiness',['Good','Low','Needs rest','Pause for health']],
  ['mood','Mood',['Fine','Stressed','Low','Prefer not to say']],
  ['choice','Preference',['Rest','Reschedule','Leave schedule alone']],
] as const

export function CheckIn() {
  const memory = useContext(CoachMemory)
  const {state}=useDemo()
  if (!memory) return null
  const day=dateKey(state.today)
  const current=memory.check?.day===day ? memory.check : undefined
  const pause=current?.energy==='Pause for health'
  return <details className="card check-in">
    <summary>Daily check-in · optional</summary>
    <div className="stack">
      <p className="hint">For today in this tab only. Skip any question. For pain, illness, injury or exhaustion choose Pause for health.</p>
      {fields.map(([key,label,values])=><label className="field" key={key}>{label}
        <select value={current?.[key] ?? ''} onChange={e=>memory.setCheck({...current,day,[key]:e.target.value})}>
          <option value="">Skip</option>
          {values.map(v=><option key={v}>{v}</option>)}
        </select>
      </label>)}
      {current && <>
        <p role="status">{pause ? replies.pause : current.energy==='Needs rest' || current.choice==='Rest' || current.time==='No time'
          ? replies.rest : current.mood==='Stressed' || current.mood==='Low' ? replies.support : 'You can change your mind at any time.'}</p>
        <a className="text-link" href="#/training">Review or move sessions manually</a>
        <button className="button" type="button" onClick={()=>memory.setCheck(undefined)}>Clear check-in</button>
      </>}
    </div>
  </details>
}
