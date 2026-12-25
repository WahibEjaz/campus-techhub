// The pages in front of the portal: log in, sign up, forgot password, and waiting for approval
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chalkboard, Eye, EyeSlash, GraduationCap, ShieldCheck } from '@phosphor-icons/react'
import { DEMO } from '../../config'
import { useCampus } from '../../data/campus'
import { explain } from '../../data/firebase'
import { semesters } from '../../lib/format'
import { Brand, Button, Choices, Field } from '../../components/ui'

function Gate({ title, children, wide }) {
  useEffect(() => { document.title = `${title} | Campus TechHub` }, [title])
  return <div className="gate"><header><Brand /><p className="soft">One home for semester projects</p></header><main className={`card ${wide ? 'wide' : ''}`}><h1>{title}</h1>{children}</main></div>
}

function DemoAccount() {
  const { enterDemo } = useCampus()
  return (
    <section className="demo-account" aria-label="Demo account">
      <p className="small soft"><b>Demo account</b> A portal with sample projects. It stays in your browser.</p>
      <div className="choices">
        {[['student', 'Student', GraduationCap], ['teacher', 'Teacher', Chalkboard], ['admin', 'Admin', ShieldCheck]].map(([role, label, Icon]) => <Button key={role} look="quiet" onClick={() => enterDemo(role)}><Icon size={19} weight="duotone" aria-hidden="true" />{label}</Button>)}
      </div>
    </section>
  )
}

function Password({ value, onChange, isNew, error }) {
  const [shown, setShown] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <Field label="Password" name="password" type={shown ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} value={value} onChange={onChange} hint={isNew && 'At least 8 characters'} error={error} style={{ paddingRight: 48 }} />
      <button type="button" className="icon-btn" style={{ position: 'absolute', right: 0, top: 28 }} aria-label={shown ? 'Hide the password' : 'Show the password'} onClick={() => setShown(!shown)}>{shown ? <EyeSlash size={20} /> : <Eye size={20} />}</button>
    </div>
  )
}

function useForm(start) {
  const [form, setForm] = useState(start)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = key => event => setForm({ ...form, [key]: event.target ? event.target.value : event })
  const send = action => async event => {
    event.preventDefault()
    setError(''); setBusy(true)
    try { await action(form) } catch (problem) { setError(problem.plain ?? explain(problem)) } finally { setBusy(false) }
  }
  return { form, set, send, error, busy }
}
const stop = plain => { throw Object.assign(new Error(plain), { plain }) }
const Problem = ({ children }) => children ? <p className="note red" role="alert">{children}</p> : null

export function Login() {
  const { logIn } = useCampus()
  const { form, set, send, error, busy } = useForm({ email: '', password: '' })
  return (
    <Gate title="Welcome back">
      <form className="form" onSubmit={send(({ email, password }) => (email && password ? logIn(email.trim(), password) : stop('Fill in your email and password.')))} noValidate>
        <Problem>{error}</Problem>
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        <Password value={form.password} onChange={set('password')} />
        <Button type="submit" wide disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
        <p className="row apart small"><Link to="/forgot">Forgot your password?</Link><Link to="/signup">Create an account</Link></p>
      </form>
      {DEMO && <DemoAccount />}
    </Gate>
  )
}

const Details = ({ form, set }) => (
  <>
    <Choices legend="I am a" name="role" value={form.role} onChange={set('role')} options={[['student', 'Student'], ['teacher', 'Teacher']]} />
    {form.role === 'teacher' && <p className="note small">An admin has to approve teacher accounts before you can use them.</p>}
    <div className="pair"><Field label="Your name" name="name" autoComplete="name" maxLength={60} value={form.name} onChange={set('name')} /><Field label="Department" name="department" maxLength={60} value={form.department} onChange={set('department')} /></div>
    {form.role === 'student' && <div className="pair"><Field label="Registration number" name="reg" maxLength={30} value={form.reg} onChange={set('reg')} /><Field label="Semester" as="select" name="semester" value={form.semester} onChange={set('semester')}>{semesters.map(number => <option key={number}>{number}</option>)}</Field></div>}
  </>
)
const EMPTY = { role: 'student', name: '', department: 'Information Technology', reg: '', semester: 1 }
const tidy = form => ({ ...form, name: form.name.trim(), department: form.department.trim(), reg: form.reg.trim() })
const checkDetails = ({ role, name, department, reg }) => {
  if (name.length < 2) stop('Write your name.')
  if (!department) stop('Write your department.')
  if (role === 'student' && !reg) stop('Write your registration number.')
}

const endsWrong = (ending, email) => ending && !email.toLowerCase().endsWith(`@${ending}`)

// What somebody filled in before they went to their mailbox
const DETAILS = 'campus-details'
const keepDetails = details => { try { details ? localStorage.setItem(DETAILS, JSON.stringify(details)) : localStorage.removeItem(DETAILS) } catch { /* private window */ } }
const keptDetails = () => { try { return JSON.parse(localStorage.getItem(DETAILS)) } catch { return null } }

export function Signup() {
  const { createLogin, createProfile, emailEnding, sendProof } = useCampus()
  const [params] = useSearchParams()
  const { form, set, send, error, busy } = useForm({ ...EMPTY, role: params.get('as') === 'teacher' ? 'teacher' : 'student', email: '', password: '' })
  const create = async values => {
    const ready = tidy(values)
    checkDetails(ready)
    if (!ready.email.includes('@')) stop('Write your email address.')
    if (ready.password.length < 8) stop('Use at least 8 characters for the password.')
    const ending = await emailEnding()
    if (endsWrong(ending, ready.email.trim())) stop(`Use your university email. It ends with @${ending}.`)
    const { email, password, ...details } = ready
    if (ending) keepDetails(details)
    const user = await createLogin(email.trim(), password)
    if (ending) await sendProof()
    else await createProfile(user, details)
  }
  return (
    <Gate title="Create your account" wide>
      <form className="form" onSubmit={send(create)} noValidate>
        <Problem>{error}</Problem>
        <Details form={form} set={set} />
        <Field label="University email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} hint="Only the admins can see it." />
        <Password isNew value={form.password} onChange={set('password')} />
        <Button type="submit" wide disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
        <p className="small">Already have one? <Link to="/login">Log in</Link></p>
      </form>
    </Gate>
  )
}

export function Forgot() {
  const { sendReset } = useCampus()
  const [sent, setSent] = useState(false)
  const { form, set, send, error, busy } = useForm({ email: '' })
  return (
    <Gate title="Set a new password">
      {sent ? <p className="note green">If there is an account for {form.email}, a link is on its way. Look in the spam folder too.</p> : (
        <form className="form" onSubmit={send(async ({ email }) => { if (!email.includes('@')) stop('Write your email address.'); await sendReset(email.trim()); setSent(true) })} noValidate>
          <Problem>{error}</Problem>
          <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          <Button type="submit" wide disabled={busy}>Send me a link</Button>
        </form>
      )}
      <p className="small"><Link to="/login">Back to log in</Link></p>
    </Gate>
  )
}

// For a login that has no profile here yet
export function FinishProfile() {
  const { createProfile, account, leave, emailEnding } = useCampus()
  const { form, set, send, error, busy } = useForm(keptDetails() ?? EMPTY)
  const [ending, setEnding] = useState()
  const [proven, setProven] = useState(account.emailVerified)
  useEffect(() => { emailEnding().then(found => setEnding(found ?? ''), () => setEnding('')) }, [emailEnding])
  if (ending === undefined) return <Gate title="One moment"><p className="soft" role="status">Loading…</p></Gate>
  if (endsWrong(ending, account.email)) return <Gate title="Another email, please"><p>You are logged in as {account.email}. Only emails that end with @{ending} can join.</p><Button look="plain" onClick={leave}>Log out</Button></Gate>
  if (ending && !proven) return <ProveEmail onDone={async () => { const kept = keptDetails(); if (kept) { await createProfile(account, kept); keepDetails(null) } setProven(true) }} />
  return (
    <Gate title="One last thing" wide>
      <form className="form" onSubmit={send(async values => { const ready = tidy(values); checkDetails(ready); await createProfile(account, ready); keepDetails(null) })} noValidate>
        <p className="soft">You are logged in as {account.email}. Tell us who you are.</p>
        <Problem>{error}</Problem>
        <Details form={form} set={set} />
        <Button type="submit" wide disabled={busy}>Open Campus TechHub</Button>
        <Button look="quiet" onClick={leave}>Log out</Button>
      </form>
    </Gate>
  )
}

function ProveEmail({ onDone }) {
  const { account, leave, sendProof, isProven } = useCampus()
  const { send, error, busy } = useForm({})
  const [again, setAgain] = useState(false)
  return (
    <Gate title="Look in your mailbox">
      <form className="form" onSubmit={send(async () => { if (!await isProven()) stop('The link has not been clicked yet. Look in the spam folder too.'); await onDone() })}>
        <p>We sent a link to <b>{account.email}</b>. Click it, then come back here.</p>
        <Problem>{error}</Problem>
        <Button type="submit" wide disabled={busy}>I have clicked it</Button>
        <Button look="plain" disabled={again} onClick={async () => { try { await sendProof(); setAgain(true) } catch { setAgain(true) } }}>{again ? 'Sent again' : 'Send it again'}</Button>
        <Button look="quiet" onClick={leave}>Log out</Button>
      </form>
    </Gate>
  )
}

export function Waiting() {
  const { leave, me } = useCampus()
  return <Gate title="Waiting for an admin"><p>Hello {me.name}. An admin still has to approve your teacher account. This page opens the portal by itself as soon as that happens.</p><Button look="plain" onClick={leave}>Log out</Button></Gate>
}

export function Closed() {
  const { leave, state } = useCampus()
  return <Gate title={state === 'blocked' ? 'This account is blocked' : 'The portal cannot be opened'}><p>{state === 'blocked' ? 'An admin has blocked this account. Contact your department if you think this is a mistake.' : 'The portal did not answer for this account. Try again in a moment.'}</p><Button look="plain" onClick={leave}>Log out</Button></Gate>
}
