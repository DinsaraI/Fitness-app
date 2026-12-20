import { createContext, useContext, useState } from 'react'
import type { Topic } from '../../supabase/functions/_shared/ai/coach'

export type Turn = { user: string; assistant: string; topic: Topic; detail?: string }
export type Thread = { id: string; turns: Turn[]; saved?: boolean }
export type Check = { day: string; time?: string; energy?: string; mood?: string; choice?: string }

export function useCoachMemory() {
  const [threads, setThreads] = useState<Thread[]>([{ id: 'first', turns: [] }])
  const [draft, setDraft] = useState('')
  const [check, setCheck] = useState<Check>()
  return { threads, setThreads, draft, setDraft, check, setCheck }
}

export const CoachMemory = createContext<ReturnType<typeof useCoachMemory> | null>(null)
export function useCoach() {
  const value = useContext(CoachMemory)
  if (!value) throw Error('Missing coach context')
  return value
}
