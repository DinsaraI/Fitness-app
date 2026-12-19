import { useState, type FormEvent } from 'react'
import { Preferences } from '../components/Preferences'
import { BaselineForm } from '../components/BaselineForm'
import { validReps, hasObservation, type Baseline } from '../data/baseline'
import { blankProfile } from '../data/profile'
import { useDemo } from '../state/demo'
import '../styles/setup.css'

const steps = ['Your profile', 'Your goals', 'Your preferences', 'Review preferences', 'Optional baseline', 'Review baseline']

export function Onboarding({ fresh, baselineOnly }: { fresh: boolean; baselineOnly: boolean }) {
  const { state, dispatch, account } = useDemo()
  const [profile, setProfile] = useState(fresh ? blankProfile : state.profile)
  const [baseline, setBaseline] = useState<Baseline>(fresh ? {} : state.baseline)
  const direct = baselineOnly && (account?.complete ?? !fresh)
  const [step, setStep] = useState(direct ? 4 : 0)
  const [beforeEdit, setBeforeEdit] = useState<typeof profile | null>(null)
  const [error, setError] = useState('')

  function go(index: number, edit = false) {
    setBeforeEdit(edit ? profile : null)
    setError('')
    setStep(index)
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  }

  async function finish(skip = false) {
    if (account) {
      if (await account.saveSetup(profile, skip ? null : baseline)) window.location.hash = '/home'
      return
    }
    if (fresh && state.draft && !window.confirm('Start fresh and discard the unsaved session and existing demo history?')) return
    const entries = Object.entries(baseline).filter(([, entry]) => hasObservation(entry))
    const unchanged = fresh ? {} : state.baseline
    dispatch({ type: 'setup', profile, fresh, baseline: skip ? unchanged : Object.fromEntries(entries) })
    window.location.hash = '/home'
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === 0 && !profile.experience) return setError('Choose your experience to continue.')
    if (step === 1 && !profile.goals.length) return setError('Choose at least one goal to continue.')
    if (step === 4 && Object.values(baseline).some(entry => !validReps(entry.reps))) {
      event.currentTarget.querySelector<HTMLInputElement>('[aria-invalid=true]')?.focus()
      return setError('Check the highlighted entries or skip the baseline.')
    }
    if (step === 5) return finish()
    go(beforeEdit ? 3 : step + 1)
  }

  return (
    <form className="card stack setup" onSubmit={advance} noValidate>
      <div>
        <div className="row">
          <span className="eyebrow">{account ? 'Account setup' : 'Demo setup'}</span>
          <span className="hint">Step {step + 1} of {steps.length}</span>
        </div>
        <div className="steps" aria-hidden="true">
          {steps.map((title, i) => <span className={i <= step ? 'filled' : ''} key={title} />)}
        </div>
        <h1 aria-live="polite">{steps[step]}</h1>
        <p className="subtitle">{account ? 'Choose what fits your routine. Leave out medical information.' : 'Use sample details. The schedule is an example. Personalized plans come later.'}</p>
        {fresh && <p className="hint">Finishing starts Day 1 and replaces the current demo history.</p>}
      </div>
      {step === 0 && account?.complete && !beforeEdit && (
        <a className="text-link" href="#/onboarding?baseline">Edit optional baseline</a>
      )}
      {step >= 4 && !direct && <button type="button" className="button" onClick={() => finish(true)}>Skip baseline and go Home</button>}
      {step < 4 ? <Preferences step={step} profile={profile} patch={changes => {
        setProfile({ ...profile, ...changes })
        setError('')
      }} edit={index => go(index, true)} /> :
        <BaselineForm privateMode={!!account} entries={baseline} review={step === 5} edit={() => go(4)}
          change={entries => { setBaseline(entries); setError('') }} />}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        {direct && step === 4 ? <a className="button" href="#/home">Cancel</a> : step === 0 && !beforeEdit
          ? account && !account.complete ? null : <a className="button" href={fresh ? '#/login' : '#/home'}>Back</a>
          : <button type="button" className="button" onClick={() => {
              if (beforeEdit) setProfile(beforeEdit)
              go(beforeEdit ? 3 : step - 1)
            }}>{beforeEdit ? 'Cancel edit' : 'Back'}</button>}
        <button disabled={account?.busy} className="button primary">{account?.busy ? 'Saving…' : beforeEdit ? 'Update review' : step === 5 ? (direct ? 'Save baseline' : 'Finish setup') : step === 4 ? 'Review baseline' : 'Continue'}</button>
      </div>
    </form>
  )
}
