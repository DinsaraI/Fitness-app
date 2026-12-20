import { client } from '../lib/supabase'
import { localBackend } from '../services/coach'
import { useEffect, useRef, useState } from 'react'
import { loadAccount, saveSetup } from '../services/profile'
import { loadSchedule, move, saveDraft, schedule } from '../services/training'
import { dateKey, zonedDate } from '../data/dates'
import type { Account, AccountData, Action } from './demo'
import { sessionReducer } from './sessions'
import { useDraftWarning } from './useDemoState'

export function useAccount(userId: string, detail?: string) {
  const [state, setState] = useState<AccountData>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState(0)
  const [checked, setChecked] = useState<string>()
  const saving = useRef(false)
  const alive = useRef(false)
  const zone = state?.timezone
  const challenge = state?.challenge
  useDraftWarning(!!state?.draft)

  useEffect(() => {
    let ignore = false
    alive.current = true
    loadAccount(userId).then(next => {
      if (!ignore) setState(next)
    }).catch(() => {
      if (!ignore) setError('Unable to load your account. Check your connection and that the Kinetix migrations have been applied.')
    })
    return () => { ignore = true; alive.current = false }
  }, [userId])

  useEffect(() => {
    if (!zone) return
    function sync() {
      const today = zonedDate(new Date(), zone)
      setState(s => !s || dateKey(s.today) === dateKey(today) ? s : { ...s, today })
    }
    const interval = window.setInterval(sync, 30000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [zone])

  useEffect(() => {
    if (!challenge || detail === undefined) return
    let ignore = false
    loadSchedule(userId, challenge, detail).then(result => {
      if (ignore) return
      setState(s => s && ({
        ...s,
        sessions: [...s.sessions.filter(item => item.id !== detail), ...result.sessions].sort((a,b) => a.date.localeCompare(b.date)),
        logs: [...s.logs.filter(log => log.sessionId !== detail), ...result.logs],
      }))
      setChecked(detail)
    }).catch(() => {
      if (!ignore) setError('Unable to check this session. Check your connection and retry.')
    })
    return () => { ignore = true }
  }, [challenge, detail, retry, userId])

  async function save(write: () => Promise<void>, message: string, finishDraft = false) {
    if (saving.current) return false
    saving.current = true
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await write()
      if (!alive.current) return false
      const next = await loadAccount(userId)
      if (!alive.current) return false
      setState(s => ({ ...next, draft: finishDraft ? null : s?.draft ?? null }))
      setNotice(message)
      return true
    } catch {
      if (alive.current) setError('Save could not be confirmed. Your changes are still here. Check your connection and try again.')
      return false
    } finally {
      saving.current = false
      if (alive.current) setBusy(false)
    }
  }

  const account: Account | undefined = state && {
    userId, complete: state.complete, busy, milestones: state.milestones,
    confirmCoach: change => save(async () => {
      if (!localBackend) throw Error('Disabled')
      await client().rpc('coach_confirm', {
        p_challenge: state.challenge.id, p_kind: change.kind, p_session: change.id,
        p_from: change.from, p_version: change.version, p_to: change.to,
        p_created: new Date(change.created).toISOString(),
      }).throwOnError()
    }, 'Schedule updated.'),
    saveSetup: (profile, entries) => save(() => saveSetup(userId, profile, entries), 'Preferences saved.'),
    saveDraft: draft => save(() => saveDraft(userId, state.sessions.find(s => s.id === draft.sessionId)!, draft), 'Session saved.', true),
    schedule: (date, keys) => save(() => schedule(userId, state.challenge.id!, date, keys), 'Added to your calendar.'),
    move: (id, date) => save(() => move(userId, state.sessions.find(s => s.id === id)!, date), 'Session moved.'),
  }

  function dispatch(action: Action) {
    if (saving.current || !('sessionId' in action) || action.type === 'save' || action.type === 'editNotes') return
    setError('')
    setNotice('')
    setState(s => s && sessionReducer(s, action))
  }

  return { state, account, dispatch, notice, error, checking: detail !== checked && detail !== undefined,
    retryDetail: () => { setError(''); setRetry(n => n + 1) },
    dismiss: () => { setNotice(''); setError('') } }
}
