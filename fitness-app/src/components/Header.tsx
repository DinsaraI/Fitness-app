import { useRef } from 'react'
import { appName } from '../brand'
import { Icon } from './Icon'

function ProfileMenu() {
  const menu = useRef<HTMLDetailsElement>(null)

  function close() {
    if (menu.current) menu.current.open = false
  }

  return (
    <details ref={menu} className="profile-options"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          close()
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}>
      <summary className="profile" aria-label="Demo profile options">
        <Icon name="profile" size={21} />
      </summary>
      <nav className="card profile-menu" aria-label="Demo profile" onClick={close}>
        <a href="#/onboarding">Edit preferences</a>
        <a href="#/login">Login preview</a>
        <a href="#/onboarding?fresh">Start fresh</a>
      </nav>
    </details>
  )
}

export function Header({ showProfile }: { showProfile: boolean }) {
  return (
    <header className="app-header">
      <div className="shell header-inner">
        <a className="brand" href="#/home" aria-label={`${appName} Home`}>
          <img src={`${import.meta.env.BASE_URL}kinetix.svg`} alt="" width="36" height="32" />
          <span>{appName}</span>
        </a>
        <span className="demo-label">{showProfile ? 'Demo data' : 'Demo preview'}</span>
        {showProfile && <ProfileMenu />}
      </div>
    </header>
  )
}
