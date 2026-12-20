import { DemoContext } from '../state/demo'
import { signOut } from '../state/useAuth'
import { useContext, useEffect, useRef } from 'react'
import { appName } from '../brand'
import { Icon } from './Icon'

function ProfileMenu() {
  const account = useContext(DemoContext)?.account
  const menu = useRef<HTMLDetailsElement>(null)

  function close() {
    if (menu.current) menu.current.open = false
  }

  useEffect(() => {
    // A touch can blur the summary before the tapped action receives its click.
    function closeOutside(event: Event) {
      const panel = menu.current
      if (panel?.open && !event.composedPath().includes(panel)) panel.open = false
    }

    document.addEventListener('pointerdown', closeOutside, true)
    document.addEventListener('focusin', closeOutside, true)
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true)
      document.removeEventListener('focusin', closeOutside, true)
    }
  }, [])

  return (
    <details ref={menu} className="profile-options"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          close()
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}>
      <summary className="profile" aria-label="Profile options">
        <Icon name="profile" size={21} />
      </summary>
      <nav className="card profile-menu" aria-label="Profile" onClick={close}>
        <a href="#/onboarding">Edit preferences</a>
        {account ? <button onClick={signOut}>Sign out</button> : <>
          <a href="#/login">Exit demo</a>
          <a href="#/onboarding?fresh">Start fresh</a>
        </>}
      </nav>
    </details>
  )
}

export function Header({ showProfile }: { showProfile: boolean }) {
  const context = useContext(DemoContext)
  return (
    <header className="app-header">
      <div className="shell header-inner">
        <a className="brand" href="#/home" aria-label={`${appName} Home`}>
          <img src={`${import.meta.env.BASE_URL}kinetix.svg`} alt="" width="36" height="32" />
          <span>{appName}</span>
        </a>
        {context && !context.account && <span className="demo-label">Demo data</span>}
        {context?.account && !showProfile && <button className="text-link" onClick={signOut}>Sign out</button>}
        {showProfile && <ProfileMenu />}
      </div>
    </header>
  )
}
