// The pages in front of the portal: log in, sign up, forgot password, and waiting for approval
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Chalkboard, Eye, EyeSlash, GraduationCap, ShieldCheck } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { explain } from '../../data/firebase'
import { semesters } from '../../lib/format'
import { Brand, Button, Choices, Field } from '../../components/ui'

function Gate({ title, children, wide }) {
  useEffect(() => { document.title = `${title} | Campus TechHub` }, [title])
  return <div className="gate"><header><Brand /><p className="soft">One home for semester projects</p></header><main className={`card ${wide ? 'wide' : ''}`}><h1>{title}</h1>{children}</main></div>
}

export function DemoButtons() {
  const { enterDemo } = useCampus()
  return (
    <div className="choices">
      {[['student', 'Student', GraduationCap], ['teacher', 'Teacher', Chalkboard], ['admin', 'Admin', ShieldCheck]].map(([role, label, Icon]) => <Button key={role} look="plain" style={{ paddingInline: 10 }} onClick={() => enterDemo(role)}><Icon size={20} weight="duotone" aria-hidden="true" />{label}</Button>)}
    </div>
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
      <p className="or">or open the demo as</p>
      <DemoButtons />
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

export function Signup() {
  const { createLogin, createProfile, wrongEnding } = useCampus()
  const { form, set, send, error, busy } = useForm({ ...EMPTY, email: '', password: '' })
  const create = async values => {
    const ready = tidy(values)
    checkDetails(ready)
    if (!ready.email.includes('@')) stop('Write your email address.')
    if (ready.password.length < 8) stop('Use at least 8 characters for the password.')
    const ending = await wrongEnding(ready.email.trim())
    if (ending) stop(`Use your university email. It ends with @${ending}.`)
    const user = await createLogin(ready.email.trim(), ready.password)
    await createProfile(user, ready)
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
  const { createProfile, account, leave, wrongEnding } = useCampus()
  const { form, set, send, error, busy } = useForm(EMPTY)
  return (
    <Gate title="One last thing" wide>
      <form className="form" onSubmit={send(async values => { const ready = tidy(values); checkDetails(ready); const ending = await wrongEnding(account.email); if (ending) stop(`Only emails that end with @${ending} can join.`); await createProfile(account, ready) })} noValidate>
        <p className="soft">You are logged in as {account.email}. Tell us who you are.</p>
        <Problem>{error}</Problem>
        <Details form={form} set={set} />
        <Button type="submit" wide disabled={busy}>Open Campus TechHub</Button>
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
  return <Gate title={state === 'blocked' ? 'This account is blocked' : 'The portal cannot be opened'}><p>{state === 'blocked' ? 'An admin has blocked this account. Contact your department if you think this is a mistake.' : 'The database did not answer for this account. Try again later, or look around in the demo.'}</p><Button look="plain" onClick={leave}>Log out</Button></Gate>
}
