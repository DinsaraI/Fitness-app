import type { ReactNode } from 'react'
import type { Route } from '../routes'
import { BottomNav } from './BottomNav'
import { Header } from './Header'

export function AppShell({ active, children }: { active?: Route; children: ReactNode }) {
  return (
    <>
      <Header showProfile={!!active} />
      <main className={active ? 'shell' : 'shell standalone'} tabIndex={-1}>{children}</main>
      {active && <BottomNav active={active} />}
    </>
  )
}
