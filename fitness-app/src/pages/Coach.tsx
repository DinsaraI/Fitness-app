import { useEffect, useRef, useState } from 'react'
import { classify, type Topic } from '../../supabase/functions/_shared/ai/coach'
import { useDemo } from '../state/demo'
import { useCoach, type Thread, type Turn } from '../state/coach'
import { archive, ask, erase, history, localBackend } from '../services/coach'
import { describe, weeklyFacts, preview, allowed, type Proposal } from '../data/coach'
import { CheckIn } from '../components/CheckIn'
import { dateKey } from '../data/dates'
import '../styles/coach.css'

const suggestions = ['Review my activity', 'Review my schedule', 'I need a rest day',
  "I'm struggling with motivation", 'Review my baseline', 'Postpone a session']

export function Coach() {
  const { state, account, dispatch } = useDemo()
  const { threads, setThreads, draft, setDraft, check } = useCoach()
  const thread = threads[0]!
  const remote = !!account && localBackend
  const [consent, setConsent] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(false)
  const [plan, setPlan] = useState<Proposal>()
  const [notice, setNotice] = useState('')
  const lock = useRef(false)
  const active = useRef(true)
  const field = useRef<HTMLTextAreaElement>(null)
  const today = dateKey(state.today)
  const daily = check?.day === today ? check : undefined
  const paused = daily?.energy === 'Pause for health' || daily?.energy === 'Needs rest'
  const canSave = remote && !thread.saved && !!thread.turns.length
  const limited = thread.turns.length >= 20

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    const box = field.current
    if (box) {
      box.style.height = 'auto'
      box.style.height = box.scrollHeight + 4 + 'px'
    }
  }, [draft, thread.id])

  async function perform(task: () => Promise<void>, sending = false) {
    if (lock.current) return
    lock.current = true
    setPending(true)
    setRetry(false)
    setError('')
    setNotice('')
    try { await task() }
    catch {
      if (active.current) {
        setError(sending ? 'No reply received. Your draft is still here. Wait a moment and retry.' :
          'Could not confirm this change. Check your connection and reload the relevant records.')
        setRetry(sending)
      }
    } finally {
      lock.current = false
      if (active.current) setPending(false)
    }
  }

  function select(next: Thread, list = threads) {
    setThreads([next, ...list.filter(t => t.id !== next.id)])
    setDraft('')
    setPlan(undefined)
    setConsent(false)
    setError('')
    setRetry(false)
    setNotice('')
  }

  function send(value: string) {
    const user = value.trim()
    if (!user || user.length > 500 || limited || thread.saved || lock.current) return
    setDraft(value)
    setPlan(undefined)
    const intent = classify(user)
    const topic: Topic = paused && intent !== 'urgent' && intent !== 'pause'
      ? daily?.energy === 'Pause for health' ? 'pause' : 'rest'
      : intent
    const useRecords = consent && ['schedule','weekly','baseline','move','rest'].includes(topic)
    void perform(async () => {
      const query = { request: crypto.randomUUID(), topic, consent: useRecords }
      // Health and distress topics always stay in the tab.
      const useEdge = remote && useRecords && topic === 'weekly'
      const facts = useRecords && topic === 'weekly' && !useEdge ? weeklyFacts(state) : undefined
      const result = await ask(query, useEdge, facts)
      if (!active.current) return
      const turn: Turn = { user, topic, assistant: result.message,
        detail: useRecords ? describe(state, topic, result.facts) : undefined }
      setThreads([{ ...thread, turns: [...thread.turns, turn] }, ...threads.slice(1)])
      if (useRecords && !paused && (topic === 'move' || topic === 'rest')) {
        const suggestion = preview(state, topic, Date.now())
        setPlan(suggestion)
        if (!suggestion) setNotice('No eligible change this week. Leave the day open or use Training.')
      }
      setDraft('')
      setConsent(false)
    }, true)
  }

  function apply(change: Proposal) {
    void perform(async () => {
      if (paused || !allowed(state, change, Date.now())) {
        setPlan(undefined)
        setError('This preview is out of date. Review your calendar again.')
        return
      }
      if (account) {
        if (!remote || !await account.confirmCoach(change)) throw Error('Conflict')
      } else dispatch({ type: 'coach', change, now: Date.now() })
      setPlan(undefined)
      setNotice('Calendar updated. Check your schedule in Training.')
    })
  }

  return (
    <div className="coach stack">
      <div className="row"><h1>AI Coach</h1><span className="eyebrow">Mock mode</span></div>
      <p className="hint">Synthetic replies only. No live AI. Responses can be inaccurate. Ask a trusted person, qualified trainer or clinician for real-world support.</p>
      <CheckIn />
      <details className="card">
        <summary>Conversations ({threads.length})</summary>
        <div className="stack">
          <p className="hint">Unsaved chats disappear on reload or sign-out. Up to 10 unsaved and 10 saved chats, 20 exchanges each. Switching clears the draft.</p>
          {remote ? <>
            <button className="button" disabled={pending} onClick={() => perform(async () => {
              const saved = await history(account.userId)
              const local = threads.filter(t => !t.saved)
              const combined = [...local, ...saved]
              select(combined[0] ?? {id:crypto.randomUUID(), turns:[]},combined)
              setNotice(saved.length + ' saved chats loaded.')
            })}>Load saved history</button>
            <p className="hint">Save a read-only copy of your exact messages and synthetic replies to this local account for up to 30 days. Excludes review details and check-in fields. Avoid personal or sensitive details.</p>
            <button className="button" disabled={!canSave || pending} onClick={() => {
              if (window.confirm('Save the messages and mock replies in this conversation to your account?')) void perform(async () => {
                const id = await archive(thread)
                select({ id, saved:true, turns:thread.turns.map(t => ({...t,detail:undefined})) },threads.slice(1))
                setNotice('Conversation saved.')
              })
            }}>Save conversation</button>
          </> : <p className="hint">Account history requires the local Supabase test setup. This preview stays in memory.</p>}
          {threads.map((t,i) => <button key={t.id} className="button thread" disabled={pending}
            aria-pressed={i===0} onClick={() => select(t)}>{t.saved ? 'Saved · ' : ''}{t.turns[0]?.user.slice(0,50) || 'New conversation'}</button>)}
          <button className="button" disabled={pending} onClick={() => {
            if (window.confirm('Delete this conversation?')) void perform(async () => {
              if (thread.saved && account) await erase(account.userId, thread.id)
              select(threads[1] ?? {id:crypto.randomUUID(), turns:[]},threads.slice(1))
              setNotice('Conversation deleted.')
            })
          }}>Delete conversation</button>
        </div>
      </details>
      <div className="row">
        <button className="text-link" disabled={pending || threads.filter(t=>!t.saved).length>=10}
          onClick={() => select({id:crypto.randomUUID(), turns:[]})}>New conversation</button>
        <a className="text-link" href="#/training">Manual scheduling</a>
      </div>
      {!thread.turns.length && <div className="card stack"><h2>How can I help today?</h2>
        <p className="hint">Ask for a review or take a break. No session needs making up.</p></div>}
      <div className="stack" role="log" aria-label="Coach messages">
        {thread.turns.map((t,i) => <div key={i} className="stack">
          <p className="card bubble mine"><strong>You</strong>{t.user}</p>
          <p className="card bubble reply"><strong>Mock Coach</strong>{t.assistant}</p>
          {t.detail && <p className="card review">{t.detail}</p>}
        </div>)}
      </div>
      {plan && !paused && <section className="card stack">
        <h2>Review change</h2>
        <p>{plan.kind === 'move' ? 'Move ' + state.sessions.find(s=>s.id===plan.id)?.title + ' from ' + plan.from + ' to ' + plan.to :
          'Add planned recovery on ' + plan.to}. No change yet.</p>
        <p className="hint">Only choose a day that works for you. A date is not medical clearance.</p>
        <button className="button" onClick={() => setPlan(undefined)}>Keep schedule</button>
        {!account || remote ? <button disabled={pending} className="button primary" onClick={() => apply(plan)}>
          {account ? 'Confirm change' : 'Confirm demo change'}</button> : <p>Preview only. Use Training to make a change.</p>}
      </section>}
      {pending && <p role="status">Working…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {limited || thread.saved ? <p>Start a new conversation to continue.</p> :
        <form className="stack" onSubmit={e=>{e.preventDefault();send(draft)}}>
          <label className="permission"><input type="checkbox" disabled={pending} checked={consent}
            onChange={e=>setConsent(e.target.checked)} />Use relevant records for the next review or preview only</label>
          <p className="hint">Optional. Weekly counts, schedule dates or baseline variations only. {remote && 'Weekly reviews request counts from local Supabase.'} No external AI sharing.</p>
          <div className="actions">{suggestions.map(s=><button type="button" key={s} className="button"
            disabled={pending || !!draft.trim()} onClick={()=>send(s)}>{s}</button>)}</div>
          <label className="field">Message
            <textarea ref={field} rows={2} maxLength={500} placeholder="Ask about your week" value={draft}
              readOnly={pending} onChange={e=>{setDraft(e.target.value);setRetry(false)}} />
          </label>
          <button className="button primary" disabled={pending || !draft.trim()}>{retry ? 'Retry' : 'Send'}</button>
        </form>}
    </div>
  )
}
