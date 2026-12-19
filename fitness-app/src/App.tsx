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
import { ComingSoon } from './pages/ComingSoon'
import { AuthPreview } from './pages/AuthPreview'
import { activeTab, parseRoute, titles, type AppRoute } from './routes'
import { appName } from './brand'
import './App.css'
import './styles/forms.css'

function Page({ route }: { route: AppRoute }) {
  const { page } = route

  switch (page) {
    case 'login':
    case 'register': return <AuthPreview key={page} register={page === 'register'} />
    case 'home': return <Home date={route.date} />
    case 'training': return <Training date={route.date} />
    case 'progress': return <Progress />
    case 'calendar': return <Calendar date={route.date} />
    case 'onboarding': return <Onboarding key={String(route.fresh)} fresh={route.fresh} />
    case 'session': return <WorkoutSession key={route.id} id={route.id} from={route.from} />
    case 'coach': return <ComingSoon />
    case 'missing': return (
      <section className="card stack">
        <h1>Page unavailable</h1>
        <p>This link doesn’t match a page in the demo.</p>
        <a className="button" href="#/home">Back to Home</a>
      </section>
    )
  }
}

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  const demo = useDemoState()
  const { page } = route

  useEffect(() => {
    function navigate() {
      setRoute(parseRoute(window.location.hash))
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }

    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  return (
    <DemoContext value={demo}>
      <AppShell active={activeTab(page)}>
        <title>{`${titles[page]} · ${appName}`}</title>
        <Page route={route} />
      </AppShell>
    </DemoContext>
  )
}
