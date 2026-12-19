export const tabs = {
  home: 'Home',
  training: 'Training',
  coach: 'Coach',
  calendar: 'Calendar',
  progress: 'Progress',
}

export type Route = keyof typeof tabs
export const titles = {
  ...tabs,
  login: 'Sign in',
  register: 'Register',
  onboarding: 'Setup',
  session: 'Session',
  missing: 'Page unavailable',
}

export type AppRoute = {
  page: keyof typeof titles
  id: string
  from: Route
  date: string | null
  fresh: boolean
  baseline: boolean
}

function isTab(value: string): value is Route {
  return Object.hasOwn(tabs, value)
}

export function parseRoute(hash: string): AppRoute {
  // Supabase owns the callback fragment until Auth finishes initializing.
  if (/^#(?:access_token|error|error_code)=/.test(hash)) hash = '#/login'
  const [path = '', query] = hash.replace(/^#\/?/, '').split('?')
  const params = new URLSearchParams(query)
  const from = params.get('from') ?? ''
  const name = path.replace(/\/$/, '')
  const session = /^training\/session(?:\/([^/]+))?$/.exec(name)
  let page: AppRoute['page'] = 'missing'

  if (!name) page = 'login'
  else if (session) page = 'session'
  else if (isTab(name) || name === 'login' || name === 'register' || name === 'onboarding') page = name

  return {
    page,
    id: session?.[1] ?? '',
    from: isTab(from) ? from : 'training',
    date: params.get('date'),
    fresh: params.has('fresh'),
    baseline: page === 'onboarding' && params.has('baseline') && !params.has('fresh'),
  }
}

export function activeTab(page: AppRoute['page']) {
  if (page === 'session') return 'training'
  return isTab(page) ? page : undefined
}

export function sessionUrl(id: string, from: Route) {
  return `#/training/session/${encodeURIComponent(id)}?from=${from}`
}
