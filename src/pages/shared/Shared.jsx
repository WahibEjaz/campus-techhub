import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle, Lifebuoy, MagnifyingGlass, Plus, Trash, UsersThree, X } from '@phosphor-icons/react'
import { useCampus, useLive } from '../../data/campus'
import { ago, date, LEVELS, list, newest, plural, semesters } from '../../lib/format'
import { Avatar, Badge, Button, Confirm, Empty, Field, Head, Modal, Track, useAction } from '../../components/ui'
import { ProjectCard } from '../../components/projects'
import { ROLE } from '../../components/Layout'

const has = (text, search) => search.toLowerCase().split(/\s+/).every(word => text.toLowerCase().includes(word))

export const Search = ({ label, value, onChange }) => (
  <div className="search"><MagnifyingGlass size={19} aria-hidden="true" /><input type="search" aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} /></div>
)
export const Pick = ({ label, value, onChange, options }) => (
  <div className="field"><select aria-label={label} value={value} onChange={event => onChange(event.target.value)}><option value="">{label}</option>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
)

/* ---- Explore ---- */

export function Explore() {
  const { projects, courses, nameOf } = useCampus()
  const [search, setSearch] = useState('')
  const [course, setCourse] = useState('')
  const [tag, setTag] = useState('')
  const done = useMemo(() => list(projects).filter(project => project.status === 'approved').sort(newest('submitted')), [projects])
  const tags = useMemo(() => { const all = {}; done.forEach(project => project.tags?.forEach(name => { all[name] = (all[name] ?? 0) + 1 })); return Object.entries(all).sort((a, b) => b[1] - a[1]).map(([name]) => [name, name]) }, [done])
  const found = done.filter(project => (!course || project.course === course) && (!tag || project.tags?.includes(tag)) && has(`${project.title} ${project.summary} ${project.tags?.join(' ')} ${nameOf(project.owner)}`, search))
  return (
    <>
      <Head title="Explore projects">Approved projects from every semester. Look for ideas, and see what was already done.</Head>
      <div className="row"><Search label="Search by title, topic or name" value={search} onChange={setSearch} /><Pick label="All courses" value={course} onChange={setCourse} options={list(courses).map(({ id, code, name }) => [id, `${code} ${name}`])} /><Pick label="All topics" value={tag} onChange={setTag} options={tags} /></div>
      <p className="soft" role="status">{plural(found.length, 'project')}</p>
      {found.length ? <div className="cards">{found.map(project => <ProjectCard key={project.id} project={project} />)}</div>
        : <div className="card"><Empty icon={MagnifyingGlass} title={done.length ? 'Nothing found' : 'No approved projects yet'} action={done.length > 0 && <Button look="plain" onClick={() => { setSearch(''); setCourse(''); setTag('') }}>Clear the search</Button>}>{done.length ? 'Try a shorter word. It could also mean that your idea is new.' : 'They show up here after a teacher approves them.'}</Empty></div>}
    </>
  )
}

/* ---- Help forum ---- */

export function Help() {
  const { help, ask, me, users, nameOf } = useCampus()
  const [search, setSearch] = useState('')
  const [show, setShow] = useState('')
  const [asking, setAsking] = useState(false)
  const go = useNavigate()
  const [run, busy] = useAction()
  const [form, setForm] = useState({ title: '', topic: '', body: '' })
  const [problem, setProblem] = useState({})
  const skills = useMemo(() => [...new Set(list(users).flatMap(user => Object.keys(user.skills ?? {})))].sort(), [users])
  const found = list(help).filter(question => (!show || question.status === show) && has(`${question.title} ${question.body} ${question.topic}`, search)).sort((a, b) => (a.status === 'solved') - (b.status === 'solved') || b.at - a.at)
  const set = key => event => setForm({ ...form, [key]: event.target.value })

  async function send(event) {
    event.preventDefault()
    const wrong = { title: form.title.trim().length < 8 && 'Write the problem in one line.', topic: !form.topic.trim() && 'Name the topic.', body: form.body.trim().length < 20 && 'Say what you tried and what happened.' }
    setProblem(wrong)
    if (Object.values(wrong).some(Boolean)) return
    const id = await run(() => ask({ title: form.title.trim(), topic: form.topic.trim(), body: form.body.trim() }), 'Your question is in the forum.')
    if (id) go(`/help/${id}`)
  }

  return (
    <>
      <Head title="Help forum" action={<Button onClick={() => setAsking(true)}><Plus size={19} weight="bold" aria-hidden="true" />Ask a question</Button>}>Ask other students and teachers, or answer someone.</Head>
      <div className="row"><Search label="Search the questions" value={search} onChange={setSearch} /><Pick label="All questions" value={show} onChange={setShow} options={[['open', 'Open'], ['solved', 'Solved']]} /></div>
      <section className="card">
        {found.length ? <ul className="lines">{found.map(question => (
          <li key={question.id}>
            <div className="row apart"><Link className="title" to={`/help/${question.id}`}>{question.title}</Link>{question.status === 'solved' ? <Badge tone="green"><CheckCircle size={15} weight="fill" aria-hidden="true" />Solved</Badge> : me.skills?.[question.topic] ? <Badge tone="blue">You know {question.topic}</Badge> : null}</div>
            <span className="meta"><Badge>{question.topic}</Badge><span>{nameOf(question.by)}</span><span>{ago(question.at)}</span></span>
          </li>
        ))}</ul> : <Empty icon={Lifebuoy} title="No questions here">{search || show ? 'Try another search.' : 'Ask the first one.'}</Empty>}
      </section>
      {asking && (
        <Modal title="Ask a question" onClose={() => setAsking(false)}>
          <form className="form" onSubmit={send} noValidate>
            <Field label="The problem in one line" maxLength={120} value={form.title} onChange={set('title')} error={problem.title} />
            <Field label="Topic" list="skills" maxLength={24} value={form.topic} onChange={set('topic')} error={problem.topic} hint="People with this skill see your question first." />
            <datalist id="skills">{skills.map(skill => <option key={skill} value={skill} />)}</datalist>
            <Field label="What did you try?" as="textarea" maxLength={3000} value={form.body} onChange={set('body')} error={problem.body} />
            <Button type="submit" disabled={busy}>Ask</Button>
          </form>
        </Modal>
      )}
    </>
  )
}

export function Question() {
  const { id } = useParams()
  const { help, me, nameOf, users, answer, solve, removeQuestion, tree } = useCampus()
  const answers = useLive(tree, `answers/${id}`).value
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [run, busy] = useAction()
  const go = useNavigate()
  const question = help?.[id] && { id, ...help[id] }
  if (!question) return <><Head title="Question" /><div className="card"><Empty icon={Lifebuoy} title="This question is not here" action={<Button to="/help">Back to the forum</Button>}>It may have been removed.</Empty></div></>
  const own = question.by === me.id
  const all = list(answers).sort((a, b) => (b.id === question.best) - (a.id === question.best) || a.at - b.at)
  const send = async event => { event.preventDefault(); if (text.trim().length > 1 && await run(() => answer(question, text.trim()), 'Your answer is there.')) setText('') }
  return (
    <>
      <Head title={question.title} action={question.status === 'solved' ? <Badge tone="green">Solved</Badge> : <Badge tone="blue">Open</Badge>}><Link to="/help">Help forum</Link></Head>
      <section className="card">
        <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{question.body}</p>
        <p className="meta"><Badge>{question.topic}</Badge><Link to={`/people/${question.by}`}>{nameOf(question.by)}</Link><span>{ago(question.at)}</span></p>
        {(own || me.role === 'admin') && <div className="row">{question.status === 'solved' && own && <Button look="plain" onClick={() => run(() => solve(question, null))}>Open it again</Button>}<Button look="red" onClick={() => setAsking(true)}><Trash size={18} aria-hidden="true" />Delete</Button></div>}
      </section>
      <section className="card">
        <h2>{all.length ? plural(all.length, 'answer') : 'No answers yet'}</h2>
        {all.map(reply => (
          <article key={reply.id} className={`speech ${reply.id === question.best ? 'best' : ''}`}>
            <div className="row apart"><span className="meta"><b style={{ color: 'var(--ink)' }}>{nameOf(reply.by)}</b>{users?.[reply.by]?.role === 'teacher' && <Badge tone="blue">Teacher</Badge>}<span>{ago(reply.at)}</span></span>{reply.id === question.best && <Badge tone="green"><CheckCircle size={15} weight="fill" aria-hidden="true" />This helped</Badge>}</div>
            <p>{reply.text}</p>
            {own && question.status === 'open' && reply.by !== me.id && <div><Button look="plain" onClick={() => run(() => solve(question, reply), 'Marked as solved.')}>This helped me</Button></div>}
          </article>
        ))}
        <form className="form" onSubmit={send}><Field label="Your answer" as="textarea" maxLength={3000} value={text} onChange={event => setText(event.target.value)} /><div><Button type="submit" disabled={busy || text.trim().length < 2}>Send the answer</Button></div></form>
      </section>
      {asking && <Confirm title="Delete this question?" yes="Delete it" onClose={() => setAsking(false)} onYes={() => { go('/help'); run(() => removeQuestion(question), 'The question is deleted.') }}>The answers go with it. This cannot be undone.</Confirm>}
    </>
  )
}

/* ---- People ---- */

const Skills = ({ skills }) => <ul className="bars">{Object.entries(skills).sort((a, b) => b[1] - a[1]).map(([skill, level]) => <li key={skill} style={{ gridTemplateColumns: 'minmax(80px, 1fr) 1fr 96px' }}><span>{skill}</span><Track value={level * 25} /><span className="small soft">{LEVELS[level - 1]}</span></li>)}</ul>

export function People() {
  const { users } = useCampus()
  const [search, setSearch] = useState('')
  const [skill, setSkill] = useState('')
  const all = list(users).filter(user => user.status === 'active' && user.role !== 'admin')
  const skills = [...new Set(all.flatMap(user => Object.keys(user.skills ?? {})))].sort().map(name => [name, name])
  const found = all.filter(user => (!skill || user.skills?.[skill]) && has(`${user.name} ${user.department} ${Object.keys(user.skills ?? {}).join(' ')}`, search)).sort((a, b) => (b.skills?.[skill] ?? 0) - (a.skills?.[skill] ?? 0) || a.name.localeCompare(b.name))
  return (
    <>
      <Head title="People">Find someone who knows what you need.</Head>
      <div className="row"><Search label="Search by name or skill" value={search} onChange={setSearch} /><Pick label="Any skill" value={skill} onChange={setSkill} options={skills} /></div>
      {found.length ? <div className="cards">{found.map(user => (
        <article key={user.id} className="card">
          <div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={user.name} /><div><Link className="title" to={`/people/${user.id}`}>{user.name}</Link><p className="small soft">{user.role === 'teacher' ? 'Teacher' : `Semester ${user.semester}`}, {user.department}</p></div></div>
          {user.about && <p className="soft">{user.about}</p>}
          {user.skills && <div className="tags">{Object.entries(user.skills).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, level]) => <Badge key={name} tone={level > 2 ? 'blue' : ''}>{name}, {LEVELS[level - 1].toLowerCase()}</Badge>)}</div>}
        </article>
      ))}</div> : <div className="card"><Empty icon={UsersThree} title="Nobody found">Try another name or skill.</Empty></div>}
    </>
  )
}

export function Person() {
  const { id } = useParams()
  const { users, projects, help, me, courses, contacts } = useCampus()
  const user = users?.[id]
  if (!user) return <><Head title="Profile" /><div className="card"><Empty icon={UsersThree} title="This person is not here" action={<Button to="/people">All people</Button>} /></div></>
  const work = list(projects).filter(project => project.owner === id && project.status === 'approved').sort(newest('submitted'))
  const teaches = list(courses).filter(course => course.teacher === id)
  const helped = list(help).filter(question => question.by === id).length
  return (
    <>
      <Head title={user.name} action={id === me.id && <Button look="plain" to="/account">Edit your profile</Button>}>{ROLE[user.role]}{user.semester ? `, semester ${user.semester}` : ''}, {user.department}</Head>
      <div className="two">
        <div className="stack">
          {user.role === 'student' ? <section className="stack"><h2>Approved projects</h2>{work.length ? <div className="cards">{work.map(project => <ProjectCard key={project.id} project={project} />)}</div> : <p className="soft">None yet.</p>}</section>
            : <section className="card"><h2>Courses</h2>{teaches.length ? <ul className="lines">{teaches.map(course => <li key={course.id}><b>{course.name}</b><span className="meta"><span>{course.code}</span><span>Semester {course.semester}</span></span></li>)}</ul> : <p className="soft">None yet.</p>}</section>}
        </div>
        <section className="card">
          <Avatar name={user.name} big />
          {user.about && <p>{user.about}</p>}
          {user.skills && <><h3>Skills</h3><Skills skills={user.skills} /></>}
          <p className="meta"><span>Here since {date(user.joined)}</span>{helped > 0 && <span>{plural(helped, 'question')} asked</span>}</p>
          {contacts?.[id] && <p className="small" style={{ overflowWrap: 'anywhere' }}>{contacts[id].email}</p>}
        </section>
      </div>
    </>
  )
}

/* ---- Your account ---- */

export function Account() {
  const { me, demo, email, users, saveProfile, changePassword } = useCampus()
  const [form, setForm] = useState({ name: me.name, about: me.about ?? '', department: me.department, ...(me.role === 'student' && { semester: me.semester, reg: me.reg }) })
  const [skill, setSkill] = useState({ name: '', level: 1 })
  const [pass, setPass] = useState({ now: '', next: '' })
  const [run, busy] = useAction()
  const skills = me.skills ?? {}
  const set = key => event => setForm({ ...form, [key]: event.target.value })
  const save = event => {
    event.preventDefault()
    if (form.name.trim().length < 2) return
    run(() => saveProfile({ ...form, name: form.name.trim(), about: form.about.trim(), ...(me.role === 'student' && { semester: Number(form.semester) }) }), 'Your profile is saved.')
  }
  const add = event => {
    event.preventDefault()
    const name = skill.name.trim().replace(/[.#$/[\]]/g, ' ').trim()
    if (name) run(() => saveProfile({ skills: { ...skills, [name]: Number(skill.level) } }), `${name} is on your profile.`).then(() => setSkill({ name: '', level: 1 }))
  }
  const without = name => { const { [name]: _, ...rest } = skills; run(() => saveProfile({ skills: Object.keys(rest).length ? rest : '' })) }
  return (
    <>
      <Head title="Your account" action={<Button look="plain" to={`/people/${me.id}`}>See how others see it</Button>}>{email}</Head>
      <div className="two">
        <div className="stack">
          <form className="card form" onSubmit={save}>
            <h2>Profile</h2>
            <div className="pair"><Field label="Name" maxLength={60} required value={form.name} onChange={set('name')} /><Field label="Department" maxLength={60} required value={form.department} onChange={set('department')} /></div>
            {me.role === 'student' && <div className="pair"><Field label="Registration number" maxLength={30} required value={form.reg} onChange={set('reg')} /><Field label="Semester" as="select" value={form.semester} onChange={set('semester')}>{semesters.map(number => <option key={number}>{number}</option>)}</Field></div>}
            <Field label="About you" as="textarea" maxLength={300} style={{ minHeight: 90 }} value={form.about} onChange={set('about')} />
            <div><Button type="submit" disabled={busy}>Save the profile</Button></div>
          </form>
          {demo ? <p className="note">The demo account has no password.</p> : (
            <form className="card form" onSubmit={event => { event.preventDefault(); run(() => changePassword(pass.now, pass.next), 'Your password is changed.').then(done => done && setPass({ now: '', next: '' })) }}>
              <h2>Password</h2>
              <div className="pair"><Field label="Your password now" type="password" autoComplete="current-password" required value={pass.now} onChange={event => setPass({ ...pass, now: event.target.value })} /><Field label="New password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters" value={pass.next} onChange={event => setPass({ ...pass, next: event.target.value })} /></div>
              <div><Button type="submit" disabled={busy}>Change the password</Button></div>
            </form>
          )}
          {!list(users).some(user => user.role === 'admin') && <section className="card"><h2>Setting up the portal?</h2><p>There is no admin yet. In the database, change <b>campus / users / {me.id} / role</b> to <b>admin</b>, and this account becomes the first one.</p></section>}
        </div>
        <section className="card">
          <h2>Skills</h2>
          {Object.keys(skills).length ? <ul className="lines">{Object.entries(skills).sort((a, b) => b[1] - a[1]).map(([name, level]) => (
            <li key={name}><div className="row apart" style={{ flexWrap: 'nowrap' }}><b>{name}</b><span className="row" style={{ flexWrap: 'nowrap', gap: 2 }}><span className="field"><select aria-label={`Level of ${name}`} value={level} onChange={event => run(() => saveProfile({ skills: { ...skills, [name]: Number(event.target.value) } }))}>{LEVELS.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}</select></span><button type="button" className="icon-btn" aria-label={`Remove ${name}`} onClick={() => without(name)}><X size={18} /></button></span></div></li>
          ))}</ul> : <p className="soft">Nothing here yet.</p>}
          <form className="form" onSubmit={add}>
            <div className="pair"><Field label="Add a skill" maxLength={24} value={skill.name} onChange={event => setSkill({ ...skill, name: event.target.value })} /><Field label="Level" as="select" value={skill.level} onChange={event => setSkill({ ...skill, level: event.target.value })}>{LEVELS.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}</Field></div>
            <div><Button type="submit" look="plain" disabled={busy || !skill.name.trim()}>Add it</Button></div>
          </form>
        </section>
      </div>
    </>
  )
}
