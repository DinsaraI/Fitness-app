import { useState, type FormEvent } from 'react'
import { appName } from '../brand'
import { Icon } from '../components/Icon'
import { validateCredentials, labels, type Errors, type Field } from '../data/preview'
import { client, supabase } from '../lib/supabase'
import '../styles/auth.css'

export function AuthForm({ register }: { register: boolean }) {
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [shown, setShown] = useState(false)
  const fields: Field[] = register ? ['email', 'password', 'confirm'] : ['email', 'password']

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const read = (key: Field) => String(data.get(key) ?? '')
    const invalid = validateCredentials(read, register)
    setErrors(invalid)
    setMessage('')
    if (Object.keys(invalid).length) return
    setBusy(true)
    const credentials = { email: read('email').trim(), password: read('password') }
    try {
      const response = register
        ? await client().auth.signUp({ ...credentials, options: {
          emailRedirectTo: new URL(window.location.pathname, window.location.origin).href,
        } })
        : await client().auth.signInWithPassword(credentials)
      const { error } = response
      if (error) {
        setMessage(error.code === 'email_not_confirmed' ? 'Confirm your email before signing in.'
          : error.status === 429 ? 'Too many attempts. Please wait and retry.'
          : !error.status || error.status >= 500 ? 'Could not reach Supabase. Check your connection and retry.'
          : register ? 'Registration failed. Check the email and try a longer password.'
          : 'Sign-in failed. Check your email and password and retry.')
      } else if (register && !response.data.session) {
        form.reset()
        setPending(true)
      }
    } catch {
      setMessage('Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (pending) return <p role="status">Check your inbox for a confirmation link. You can sign in after confirming your email.</p>
  return (
    <form className="stack" onSubmit={submit} method="post" noValidate>
      {fields.map(field => {
        const password = field !== 'email'
        return (
          <div className="field" key={field}>
            <label htmlFor={field}>{labels[field]}</label>
            <div className="preview-input">
              <input id={field} name={field} required disabled={busy}
                autoComplete={!password ? 'email' : register ? 'new-password' : 'current-password'}
                type={!password ? 'email' : shown ? 'text' : 'password'}
                aria-invalid={!!errors[field]} aria-describedby={errors[field] ? field + '-error' : undefined} />
              {field === 'password' && <button type="button" aria-label={shown ? 'Hide password' : 'Show password'}
                onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>}
            </div>
            {errors[field] && <span className="error" role="alert" id={field + '-error'}>{errors[field]}</span>}
          </div>
        )
      })}
      {message && <p className="error" role="alert">{message}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Register' : 'Sign in'}</button>
    </form>
  )
}

type Props = { register: boolean; enterDemo: (fresh: boolean) => void; message?: string }

export function AuthScreen({ register, enterDemo, message }: Props) {
  return (
    <section className="card auth-panel">
      <div className="auth-visual">
        <span><Icon name="flag" size={20} />100-day challenge</span>
        <strong>Strength.<br />Consistency.<br /><em>Recovery.</em></strong>
      </div>
      <div className="auth-content stack">
        <div>
          <h1>{register ? 'Create an account' : 'Welcome back'}</h1>
          {message && <p className="error" role="alert">{message}</p>}
        </div>
        {supabase ? <>
          <AuthForm register={register} />
          <p className="auth-link">
            {register ? 'Already registered? ' : `New to ${appName}? `}
            <a href={register ? '#/login' : '#/register'}>{register ? 'Sign in' : 'Register'}</a>
          </p>
        </> : <p role="status">Account access is unavailable. Configure the Supabase URL and publishable key to sign in.</p>}
        <div className="demo-actions">
          <button className="button" onClick={() => enterDemo(false)}>Enter demo <Icon name="arrow" size={20} /></button>
          <button className="button" onClick={() => enterDemo(true)}>Start fresh demo</button>
        </div>
        <p className="hint">The demo uses sample data. Changes disappear on refresh and never reach your account.</p>
      </div>
    </section>
  )
}
