import { useEffect, useState } from 'react'
import { DemoContext } from './state/demo'
import { useDemoState } from './state/useDemoState'
import { Onboarding } from './pages/Onboarding'
import { Training } from './pages/Training'
import { Progress } from './pages/Progress'
import { WorkoutSession } from './pages/WorkoutSession'
import { AppShell } from './components/AppShell'
import { Home } from './pages/Home'
import { Calendar } from './pages/Calendar'
import { Coach } from './pages/Coach'
import { CoachMemory, useCoachMemory } from './state/coach'
import { signOut, useAuth } from './state/useAuth'
import { useAccount } from './state/useAccount'
import { AuthScreen } from './pages/AuthPreview'
import { activeTab, parseRoute, titles, type AppRoute } from './routes'
import { appName } from './brand'
import './App.css'
import './styles/forms.css'

function Page({ route }: { route: AppRoute }) {
  const { page } = route

  switch (page) {
    case 'login':
    case 'register': return null
    case 'home': return <Home date={route.date} />
    case 'training': return <Training date={route.date} />
    case 'progress': return <Progress />
    case 'calendar': return <Calendar date={route.date} />
    case 'onboarding': return <Onboarding key={String(route.fresh) + String(route.baseline)} fresh={route.fresh} baselineOnly={route.baseline} />
    case 'session': return <WorkoutSession key={route.id} id={route.id} from={route.from} />
    case 'coach': return <Coach />
    case 'missing': return (
      <section className="card stack">
        <h1>Page unavailable</h1>
        <p>This link doesn’t match a page in Kinetix.</p>
        <a className="button" href="#/home">Back to Home</a>
      </section>
    )
  }
}

function Screen({ route }: { route: AppRoute }) {
  return (
    <AppShell active={activeTab(route.page)}>
      <title>{`${titles[route.page]} · ${appName}`}</title>
      <Page route={route} />
    </AppShell>
  )
}

export function DemoApp({ route }: { route: AppRoute }) {
  const demo = useDemoState()
  const memory = useCoachMemory()
  return <DemoContext value={demo}><CoachMemory value={memory}><Screen route={route} /></CoachMemory></DemoContext>
}

function Redirect({ to }: { to: string }) {
  useEffect(() => { window.location.replace('#/' + to) }, [to])
  return <main className="shell standalone" role="status">Opening Kinetix…</main>
}

function PrivateApp({ userId, route }: { userId: string; route: AppRoute }) {
  const memory = useCoachMemory()
  const data = useAccount(userId, route.page === 'session' ? route.id : undefined)
  const { account, state, dispatch, error, notice } = data
  if (!account || !state || data.checking) return (
    <main className="shell standalone stack">
      {error ? <>
        <p className="error" role="alert">{error}</p>
        <button className="button" onClick={() => state ? data.retryDetail() : window.location.reload()}>Retry</button>
        {state && <a className="text-link" href="#/training">Back to Training</a>}
      </> : <p role="status">Loading your account…</p>}
      <button className="text-link" onClick={signOut}>Sign out</button>
    </main>
  )
  if (!account.complete && route.page !== 'onboarding') return <Redirect to="onboarding" />
  if (route.page === 'login' || route.page === 'register' || route.fresh) return <Redirect to={account.complete ? 'home' : 'onboarding'} />
  return (
    <DemoContext value={{ state, dispatch, account }}>
      {(error || notice || account.busy) && <div className="card row save-message" role={error ? 'alert' : 'status'}>
        {account.busy ? 'Saving…' : error || notice}
        {!account.busy && <button className="text-link" onClick={data.dismiss}>Dismiss</button>}
      </div>}
      <CoachMemory value={memory}><div inert={account.busy}><Screen route={route} /></div></CoachMemory>
    </DemoContext>
  )
}

export default function App() {
  const auth = useAuth()
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    function navigate() {
      const next = parseRoute(window.location.hash)
      if (next.page === 'login' || next.page === 'register') setDemo(false)
      setRoute(next)
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }

    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  if (auth.loading) return <main className="shell standalone" role="status">Checking sign-in…</main>
  if (auth.retryLogout) return <main className="shell standalone stack">
    <p role="alert">{auth.message}</p><button className="button" onClick={signOut}>Retry sign-out</button>
  </main>
  if (auth.userId) return <PrivateApp key={auth.userId} userId={auth.userId} route={route} />
  if (demo) return <DemoApp route={route} />
  if (route.page !== 'login' && route.page !== 'register') return <Redirect to="login" />
  function enterDemo(fresh: boolean) {
    window.location.hash = fresh ? '/onboarding?fresh' : '/home'
    setRoute(parseRoute(window.location.hash))
    setDemo(true)
  }
  return (
    <AppShell>
      <title>{`${titles[route.page]} · ${appName}`}</title>
      <AuthScreen key={route.page} register={route.page === 'register'} enterDemo={enterDemo} message={auth.message} />
    </AppShell>
  )
}
