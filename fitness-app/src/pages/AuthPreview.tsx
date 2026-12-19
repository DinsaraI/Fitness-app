import { useRef, useState } from 'react'
import { appName } from '../brand'
import { Icon } from '../components/Icon'
import { validatePreview, labels, type Errors, type Field } from '../data/preview'
import '../styles/auth.css'

const loginFields: Field[] = ['email', 'password']
const registrationFields: Field[] = ['display', 'email', 'password', 'confirm']

function ExampleFields({ register }: { register: boolean }) {
  const group = useRef<HTMLDivElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [checked, setChecked] = useState(false)
  const [shown, setShown] = useState<Partial<Record<Field, boolean>>>({})
  const fields = register ? registrationFields : loginFields

  function input(field: Field) {
    return group.current?.querySelector<HTMLInputElement>('#' + field)
  }

  // Keep the examples in the inputs only. There is no login request or form submission.
  function validate() {
    return validatePreview(field => input(field)?.value ?? '', register)
  }

  function check() {
    const next = validate()
    const first = fields.find(field => next[field])
    setErrors(next)
    setChecked(!first)
    if (first) {
      input(first)?.focus()
      return
    }
    group.current?.querySelectorAll('input').forEach(element => { element.value = '' })
    setShown({})
  }

  return (
    <div ref={group} className="stack" role="group" aria-labelledby="preview-title"
      onInput={() => {
        setChecked(false)
        if (Object.keys(errors).length) setErrors(validate())
      }}
      onKeyDown={event => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.nativeEvent.isComposing) {
          event.preventDefault()
          check()
        }
      }}>
      {fields.map(field => {
        const secret = field === 'password' || field === 'confirm'
        const visible = shown[field]
        const toggle = visible ? 'Hide' : 'Show'
        const error = errors[field]
        return (
          <div className="field" key={field}>
            <label htmlFor={field}>{labels[field]}</label>
            <div className="preview-input">
              <input id={field} required autoComplete={secret ? 'new-password' : 'off'}
                type={secret && !visible ? 'password' : field === 'email' ? 'email' : 'text'}
                placeholder={field === 'email' ? 'alex@example.com' : field === 'display' ? 'Alex' : 'Sample only'}
                aria-invalid={!!error} aria-describedby={error ? field + '-error' : undefined} />
              {secret && (
                <button type="button" aria-controls={field}
                  aria-label={`${toggle} ${labels[field].toLowerCase()}`}
                  onClick={() => setShown({ ...shown, [field]: !visible })}>{toggle}</button>
              )}
            </div>
            {error && <span id={field + '-error'} className="error" role="alert">{error}</span>}
          </div>
        )
      })}
      <button className="button" type="button" onClick={check}>{register ? 'Register' : 'Sign in'} (preview)</button>
      {checked && <p role="status">Example fields checked and cleared. No account was created or accessed.</p>}
    </div>
  )
}

export function AuthPreview({ register }: { register: boolean }) {
  return (
    <section className="card auth-panel">
      <div className="auth-visual">
        <span><Icon name="flag" size={20} />100-day challenge</span>
        <strong>Strength.<br />Consistency.<br /><em>Recovery.</em></strong>
      </div>
      <div className="auth-content stack">
        <div>
          <h1 id="preview-title">{register ? 'Create an account' : 'Welcome back'}</h1>
          <p className="subtitle">Preview only. Use made-up details. Sign-in and registration are unavailable.</p>
        </div>
        <ExampleFields register={register} />
        <p className="auth-link">
          {register ? 'Already registered? ' : `New to ${appName}? `}
          <a href={register ? '#/login' : '#/register'}>{register ? 'Sign in' : 'Register'}</a>
        </p>
        <div className="demo-actions">
          <a className="button primary" href="#/home">Enter demo <Icon name="arrow" size={20} /></a>
          <a className="button" href="#/onboarding?fresh">Start fresh</a>
        </div>
        <p className="hint">Explore a sample week or start fresh with your own demo preferences. Refreshing clears changes.</p>
      </div>
    </section>
  )
}
