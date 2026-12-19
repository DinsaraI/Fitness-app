import { useEffect, useReducer } from 'react'
import { initialDemo, reducer } from './demo'

export function useDemoState() {
  const [state, dispatch] = useReducer(reducer, initialDemo)

  // A sleeping tab may miss midnight. Resync on return without replacing its logs.
  useEffect(() => {
    let timer: number
    function syncDay() {
      window.clearTimeout(timer)
      const now = new Date()
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      dispatch({ type: 'syncDay', now })
      timer = window.setTimeout(syncDay, midnight.getTime() - now.getTime())
    }
    syncDay()
    document.addEventListener('visibilitychange', syncDay)
    return () => {
      document.removeEventListener('visibilitychange', syncDay)
      window.clearTimeout(timer)
    }
  }, [])

  useDraftWarning(!!state.draft)
  return { state, dispatch }
}

export function useDraftWarning(hasDraft: boolean) {
  useEffect(() => {
    if (!hasDraft) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasDraft])
}
