import { dateKey, addDays, calendarDates, localDate, zonedDate } from './dates.ts'
import { movements } from './baseline.ts'
import type { Schedule } from './workouts.ts'
import type { Demo } from '../state/demo.ts'
import type { Topic, Facts } from '../../supabase/functions/_shared/ai/coach.ts'

export type Proposal = { kind:'rest'|'move'; id:string|null; from:string|null; version:string|null; to:string; created:number }

export function preview(state: Schedule, intent:'move'|'rest', now:number): Proposal | undefined {
  const { challenge, today, sessions, logs, draft } = state
  const day = dateKey(today)
  const end = dateKey(addDays(localDate(challenge.start),challenge.length-1))
  if ((challenge.status && challenge.status !== 'active') || day < challenge.start || day > end) return
  const open = (key:string) => key <= end && !sessions.some(s=>s.date===key)
  if (intent === 'rest' && open(day)) {
    return {kind:'rest',id:null,from:null,version:null,to:day,created:now}
  }
  const source = sessions.find(s => s.date>=day && (intent==='move' || s.date===day)
    && s.plan!=='rest' && draft?.sessionId!==s.id && !logs.some(l=>l.sessionId===s.id))
  if (!source) return
  for(let offset=1;offset<=6;offset++){
    const to=dateKey(addDays(today,offset))
    if (to>source.date && open(to)) return {
      kind:'move',id:source.id,from:source.date,version:source.version ?? null,to,created:now,
    }
  }
  return undefined
}

export function allowed(state: Schedule, p: Proposal, now:number) {
  if (!Number.isFinite(p.created) || p.created>now || now-p.created>600000) return false
  const expected=preview(state,p.kind,p.created)
  return !!expected && Object.keys(p).length===Object.keys(expected).length &&
    (Object.keys(expected) as (keyof Proposal)[]).every(k=>p[k]===expected[k])
}

export function applyDemo(state: Demo, p: Proposal, now:number): Demo {
  if (state.timezone || !allowed(state,p,now)) return state
  const sessions = state.sessions.map(s=>s.id===p.id ? {...s,date:p.to,plan:'rescheduled' as const} : s)
  if (p.kind==='rest') sessions.push({id:'rest-'+p.to,date:p.to,plan:'rest',title:'Recovery day',category:'Planned recovery',activities:[]})
  return {...state,sessions:sessions.sort((a,b)=>a.date.localeCompare(b.date))}
}

export function weeklyFacts(state: Schedule): Facts {
  const week = calendarDates(state.today,'week').map(dateKey)
  const facts = { completed:0,partial:0,recovery:0,skipped:0,
    planned:state.sessions.filter(s=>week.includes(s.date) && s.plan==='rest').length }
  for (const log of state.logs) {
    if (week.includes(dateKey(zonedDate(new Date(log.savedAt),state.timezone)))) facts[log.outcome]++
  }
  return facts
}

export function describe(state: Demo, topic:Topic, facts?:Facts) {
  if (topic==='weekly' && facts) {
    const week=calendarDates(state.today,'week').map(dateKey)
    return week[0]+' – '+week[6]+'\nSaved logs by save date · '+facts.completed+' completed · '+facts.partial+
      ' partial · '+facts.skipped+' skipped · '+facts.recovery+' recovery\nCalendar · '+facts.planned+' planned rest days'
  }
  if (topic==='baseline') return movements.map(m=>{
    const item=state.baseline[m.id]
    return m.title+' · '+(item ? item.variation+(item.reps===''?' · count omitted':' · '+item.reps+' reps') : 'No entry')
  }).join('\n')
  if (topic==='schedule') {
    const days = state.sessions.filter(s=>s.date>=dateKey(state.today) && s.date<=dateKey(addDays(state.today,6)))
    return 'Calendar · next seven days\n'+(days.map(s=>s.date+' · '+s.title).join('\n') || 'No sessions scheduled.')
  }
  return undefined
}
