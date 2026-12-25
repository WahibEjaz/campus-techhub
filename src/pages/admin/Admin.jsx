import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, DownloadSimple, FolderOpen, Plus, Printer, ShieldCheck } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { csv, saveAs } from '../../lib/files'
import { ago, date, DAY, GRADES, left, list, newest, plural, semesters, STATUS } from '../../lib/format'
import { Avatar, Badge, Button, Confirm, Empty, Field, Head, Modal, Track, useAction } from '../../components/ui'
import { Report, Similar } from '../../components/projects'
import { ROLE } from '../../components/Layout'
import { ProjectTable } from '../teacher/Teacher'
import { Pick, Search } from '../shared/Shared'

const useAll = () => { const { projects } = useCampus(); return useMemo(() => list(projects).sort(newest('submitted')), [projects]) }
const count = (items, key) => Object.entries(items.reduce((all, item) => { for (const name of [].concat(key(item) ?? [])) all[name] = (all[name] ?? 0) + 1; return all }, {})).sort((a, b) => b[1] - a[1])

const Bars = ({ rows, suffix = '' }) => {
  const most = Math.max(...rows.map(([, number]) => number), 1)
  return rows.length ? <ul className="bars">{rows.map(([name, number]) => <li key={name}><span>{name}</span><Track value={(number / most) * 100} /><span className="num">{number}{suffix}</span></li>)}</ul> : <p className="soft">There is no data yet.</p>
}

export function Dashboard() {
  const { users, courses, checks, flagOf, help } = useCampus()
  const all = useAll()
  const people = list(users)
  const pending = people.filter(user => user.status === 'pending')
  const flagged = all.filter(project => flagOf(project) === 'open')
  return (
    <>
      <Head title="Overview">{flagged.length + pending.length ? 'Some things need a decision from you.' : 'Nothing needs a decision right now.'}</Head>
      <div className="facts">
        <Link to="/admin/submissions"><b className="num">{all.length}</b><span className="soft">Projects</span></Link>
        <Link to="/admin/users"><b className="num">{people.filter(user => user.role === 'student').length}</b><span className="soft">Students</span></Link>
        <Link to="/admin/integrity"><b className="num">{flagged.length}</b><span className="soft">To check for copying</span></Link>
        <Link to="/admin/users"><b className="num">{pending.length}</b><span className="soft">Teachers waiting</span></Link>
      </div>
      <div className="two">
        <div className="stack">
          <section className="card">
            <div className="row apart"><h2>Needs a decision</h2></div>
            {flagged.length + pending.length ? <ul className="lines">
              {flagged.map(project => <li key={project.id}><div className="row apart"><Link className="title" to="/admin/integrity">{project.title}</Link><Badge tone="red">{checks[project.id].score}% similar</Badge></div><span className="meta">{ago(project.submitted)}</span></li>)}
              {pending.map(user => <li key={user.id}><div className="row apart"><Link className="title" to="/admin/users">{user.name}</Link><Badge tone="amber">Wants a teacher account</Badge></div><span className="meta">{ago(user.joined)}</span></li>)}
            </ul> : <Empty icon={ShieldCheck} title="All clear">Copied projects and new teachers show up here.</Empty>}
          </section>
          <section className="card"><h2>Latest projects</h2><ProjectTable short projects={all.slice(0, 6)} empty={<Empty icon={FolderOpen} title="No projects yet" />} /></section>
        </div>
        <div className="stack">
          <section className="card"><h2>Projects by course</h2><Bars rows={count(all, project => courses?.[project.course]?.name ?? 'Removed course')} /></section>
          <section className="card"><h2>Most common skills</h2><Bars rows={count(people, user => Object.keys(user.skills ?? {})).slice(0, 6)} /></section>
          <section className="card"><h2>Help forum</h2><p>{list(help).filter(question => question.status === 'solved').length} of {plural(list(help).length, 'question')} solved</p></section>
        </div>
      </div>
    </>
  )
}

export function Users() {
  const { users, contacts, me, setPerson } = useCampus()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [run, busy] = useAction()
  const found = list(users).filter(user => (!role || user.role === role) && `${user.name} ${contacts?.[user.id]?.email} ${user.reg ?? ''}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || a.name.localeCompare(b.name))
  const change = (user, changes, done) => run(() => setPerson(user, changes), done)
  return (
    <>
      <Head title="Users">Give people a role, open teacher accounts, and block an account.</Head>
      <div className="row"><Search label="Search by name, email or number" value={search} onChange={setSearch} /><Pick label="Every role" value={role} onChange={setRole} options={Object.entries(ROLE)} /></div>
      <section className="card">
        {found.length ? <div className="tablebox" tabIndex={0} role="region" aria-label="Users"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Number</th><th>Role</th><th>Account</th><th><span className="hide">Actions</span></th></tr></thead>
          <tbody>{found.map(user => (
            <tr key={user.id}>
              <td><span className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={user.name} /><Link to={`/people/${user.id}`}>{user.name}</Link></span></td>
              <td>{contacts?.[user.id]?.email}</td><td style={{ whiteSpace: 'nowrap' }}>{user.reg ?? ''}</td>
              <td>{user.id === me.id ? ROLE[user.role] : <span className="field"><select style={{ minWidth: 118 }} aria-label={`Role of ${user.name}`} disabled={busy} value={user.role} onChange={event => change(user, { role: event.target.value }, `${user.name} is now ${event.target.value === 'admin' ? 'an admin' : `a ${event.target.value}`}.`)}>{Object.entries(ROLE).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></span>}</td>
              <td><Badge tone={{ active: 'green', pending: 'amber', blocked: 'red' }[user.status]}>{{ active: 'Active', pending: 'Waiting', blocked: 'Blocked' }[user.status]}</Badge></td>
              <td>{user.id !== me.id && (user.status === 'active' ? <Button look="red" disabled={busy} onClick={() => change(user, { status: 'blocked' }, `${user.name} cannot use the portal any more.`)}>Block</Button> : <Button look="plain" disabled={busy} onClick={() => change(user, { status: 'active' }, `${user.name} can use the portal now.`)}>{user.status === 'pending' ? 'Approve' : 'Unblock'}</Button>)}</td>
            </tr>
          ))}</tbody>
        </table></div> : <Empty title="Nobody found">Try another search.</Empty>}
      </section>
    </>
  )
}

export function Courses() {
  const { courses, users, projects, nameOf, saveCourse, removeCourse } = useCampus()
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [run, busy] = useAction()
  const teachers = list(users).filter(user => user.role === 'teacher' && user.status === 'active')
  const all = list(courses).sort((a, b) => a.code.localeCompare(b.code))
  const set = key => event => setEditing({ ...editing, [key]: event.target.value })
  const save = async event => {
    event.preventDefault()
    const { id, code, name, semester, teacher, brief } = editing
    if (await run(() => saveCourse({ ...(id && { id }), code: code.trim(), name: name.trim(), semester: Number(semester), teacher, deadline: new Date(`${editing.day}T23:59`).getTime(), ...(brief && { brief }) }), 'The course is saved.')) setEditing(null)
  }
  const day = at => { const found = new Date(at); return `${found.getFullYear()}-${String(found.getMonth() + 1).padStart(2, '0')}-${String(found.getDate()).padStart(2, '0')}` }
  return (
    <>
      <Head title="Courses" action={<Button disabled={!teachers.length} onClick={() => setEditing({ code: '', name: '', semester: 1, teacher: teachers[0].id, day: day(Date.now() + 30 * DAY) })}><Plus size={19} weight="bold" aria-hidden="true" />Add a course</Button>}>Every course has one teacher, who reviews what is sent in.</Head>
      {!teachers.length && <p className="note amber">There is no teacher yet. Approve one under <Link to="/admin/users">Users</Link> first.</p>}
      <section className="card">
        {all.length ? <div className="tablebox" tabIndex={0} role="region" aria-label="Courses"><table>
          <thead><tr><th>Code</th><th>Course</th><th>Semester</th><th>Teacher</th><th>Deadline</th><th>Projects</th><th><span className="hide">Actions</span></th></tr></thead>
          <tbody>{all.map(course => (
            <tr key={course.id}><td style={{ whiteSpace: 'nowrap' }}>{course.code}</td><td style={{ minWidth: 170 }}><b>{course.name}</b></td><td className="num">{course.semester}</td><td>{nameOf(course.teacher)}</td><td style={{ whiteSpace: 'nowrap' }}>{date(course.deadline)} <span className="small soft">({left(course.deadline)})</span></td><td className="num">{list(projects).filter(project => project.course === course.id).length}</td>
              <td><span className="row" style={{ flexWrap: 'nowrap' }}><Button look="quiet" aria-label={`Edit ${course.name}`} onClick={() => setEditing({ ...course, day: day(course.deadline) })}>Edit</Button><Button look="red" aria-label={`Remove ${course.name}`} onClick={() => setRemoving(course)}>Remove</Button></span></td></tr>
          ))}</tbody>
        </table></div> : <Empty icon={BookOpen} title="No courses yet">Add the first one, so students can send in projects.</Empty>}
      </section>
      {editing && (
        <Modal title={editing.id ? 'Edit the course' : 'Add a course'} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={save}>
            <div className="pair"><Field label="Code" required maxLength={12} value={editing.code} onChange={set('code')} /><Field label="Semester" as="select" value={editing.semester} onChange={set('semester')}>{semesters.map(number => <option key={number}>{number}</option>)}</Field></div>
            <Field label="Name" required maxLength={80} value={editing.name} onChange={set('name')} />
            <div className="pair"><Field label="Teacher" as="select" required value={editing.teacher} onChange={set('teacher')}>{!teachers.some(({ id }) => id === editing.teacher) && <option value="">Choose</option>}{teachers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</Field><Field label="Deadline" type="date" required value={editing.day} onChange={set('day')} /></div>
            <Button type="submit" disabled={busy}>Save the course</Button>
          </form>
        </Modal>
      )}
      {removing && <Confirm title={`Remove ${removing.name}?`} yes="Remove it" onClose={() => setRemoving(null)} onYes={() => run(() => removeCourse(removing.id), 'The course is removed.')}>Projects that were already sent in stay, but no teacher can review them any more.</Confirm>}
    </>
  )
}

export function Submissions() {
  const { courses, nameOf } = useCampus()
  const all = useAll()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [course, setCourse] = useState('')
  const found = all.filter(project => (!status || project.status === status) && (!course || project.course === course) && `${project.title} ${nameOf(project.owner)}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <Head title="Submissions">Every project on the portal.</Head>
      <div className="row"><Search label="Search by title or student" value={search} onChange={setSearch} /><Pick label="Every status" value={status} onChange={setStatus} options={Object.entries(STATUS).map(([id, { label }]) => [id, label])} /><Pick label="All courses" value={course} onChange={setCourse} options={list(courses).map(({ id, code }) => [id, code])} /></div>
      <section className="card"><p className="soft" role="status">{plural(found.length, 'project')}</p><ProjectTable projects={found} empty={<Empty icon={FolderOpen} title="Nothing found">Try another search.</Empty>} /></section>
    </>
  )
}

export function Integrity() {
  const { checks, flagOf, nameOf, threshold, settle } = useCampus()
  const all = useAll()
  const [picked, setPicked] = useState(null)
  const [note, setNote] = useState('')
  const [run, busy] = useAction()
  const flagged = all.filter(project => flagOf(project)).sort((a, b) => (flagOf(b) === 'open') - (flagOf(a) === 'open') || checks[b.id].score - checks[a.id].score)
  const project = flagged.find(({ id }) => id === picked) ?? flagged[0]
  const decide = state => run(() => settle(project, state, note.trim() || 'No note'), state === 'cleared' ? 'Marked as fine.' : 'Marked as copied. The teacher knows.').then(() => setNote(''))
  return (
    <>
      <Head title="Integrity" action={<Button look="plain" to="/admin/settings">Change the limit</Button>}>Projects that are at least {threshold}% like an earlier one.</Head>
      {project ? (
        <div className="two" style={{ gridTemplateColumns: undefined }}>
          <section className="card">
            <h2><Link to={`/project/${project.id}`}>{project.title}</Link></h2>
            <p className="meta"><span>{nameOf(project.owner)}</span><span>Sent {date(project.submitted)}</span></p>
            <Similar project={project} />
            <Report project={project} />
          </section>
          <div className="stack">
            <section className="card">
              <h2>Decision</h2>
              {flagOf(project) !== 'open' && <p className={`note ${flagOf(project) === 'cleared' ? 'green' : 'red'}`}>{flagOf(project) === 'cleared' ? 'You marked this as fine.' : 'You marked this as copied.'}</p>}
              <Field label="Note for the record (optional)" as="textarea" maxLength={300} style={{ minHeight: 80 }} value={note} onChange={event => setNote(event.target.value)} />
              <div className="row"><Button look="plain" disabled={busy} onClick={() => decide('cleared')}>It is fine</Button><Button look="red" disabled={busy} onClick={() => decide('confirmed')}>It was copied</Button></div>
              <p className="small soft">The teacher still sets the result. Same sentences can also be quotes, a template or a shared group report.</p>
            </section>
            <section className="card">
              <h2>{plural(flagged.length, 'project')} above the limit</h2>
              <ul className="lines">{flagged.map(found => <li key={found.id}><div className="row apart"><button type="button" className="btn quiet" style={{ paddingInline: 0, whiteSpace: 'normal', textAlign: 'left' }} aria-pressed={found.id === project.id} onClick={() => setPicked(found.id)}>{found.title}</button><Similar project={found} short /></div><span className="meta">{{ open: 'Not decided', cleared: 'Fine', confirmed: 'Copied' }[flagOf(found)]}</span></li>)}</ul>
            </section>
          </div>
        </div>
      ) : <div className="card"><Empty icon={ShieldCheck} title="All clear">No project is above the limit.</Empty></div>}
    </>
  )
}

export function Reports() {
  const { courses, users, reviews, checks, nameOf, help } = useCampus()
  const all = useAll()
  const today = new Date().toISOString().slice(0, 10)
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => { const day = new Date(); day.setDate(1); day.setMonth(day.getMonth() - i); return [day.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }), all.filter(project => { const sent = new Date(project.submitted); return sent.getMonth() === day.getMonth() && sent.getFullYear() === day.getFullYear() }).length] }), [all])
  const bands = [['0 to 15%', 0, 15], ['16 to 39%', 16, 39], ['40 to 69%', 40, 69], ['70% and more', 70, 100]].map(([name, from, to]) => [name, all.filter(project => checks?.[project.id] && checks[project.id].score >= from && checks[project.id].score <= to).length])
  const students = list(users).filter(user => user.role === 'student')
  const download = (name, rows) => saveAs(`${name}-${today}.csv`, csv(rows))
  return (
    <>
      <Head title="Reports" action={<Button look="plain" onClick={() => window.print()}><Printer size={19} aria-hidden="true" />Print</Button>}>Download the data, or read it here.</Head>
      <section className="card">
        <h2>Download as a spreadsheet</h2>
        <div className="row">
          <Button look="plain" onClick={() => download('projects', [['Title', 'Student', 'Number', 'Course', 'Semester', 'Status', 'Grade', 'Similar %', 'Sent in'], ...all.map(project => [project.title, nameOf(project.owner), users[project.owner]?.reg, courses[project.course]?.code, project.semester, STATUS[project.status].label, reviews?.[project.id]?.grade, checks?.[project.id]?.score, date(project.submitted)])])}><DownloadSimple size={19} aria-hidden="true" />Projects</Button>
          <Button look="plain" onClick={() => download('students', [['Name', 'Number', 'Semester', 'Department', 'Projects', 'Approved', 'Skills'], ...students.map(user => [user.name, user.reg, user.semester, user.department, all.filter(({ owner }) => owner === user.id).length, all.filter(({ owner, status }) => owner === user.id && status === 'approved').length, Object.keys(user.skills ?? {}).join(', ')])])}><DownloadSimple size={19} aria-hidden="true" />Students</Button>
        </div>
      </section>
      <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(420px, 100%), 1fr))' }}>
        <section className="card"><h2>Projects by month</h2><Bars rows={months} /></section>
        <section className="card"><h2>Status now</h2><Bars rows={count(all, project => STATUS[project.status].label)} /></section>
        <section className="card"><h2>How similar projects are</h2><Bars rows={bands} /></section>
        <section className="card"><h2>Grades</h2><Bars rows={count(Object.values(reviews ?? {}), review => review.grade).sort((a, b) => GRADES.indexOf(a[0]) - GRADES.indexOf(b[0]))} /></section>
        <section className="card"><h2>Topics</h2><Bars rows={count(all, project => project.tags).slice(0, 8)} /></section>
        <section className="card"><h2>Questions in the forum</h2><Bars rows={count(list(help), question => question.topic).slice(0, 8)} /></section>
      </div>
    </>
  )
}

export function Settings() {
  const { settings, threshold, saveSettings } = useCampus()
  const [limit, setLimit] = useState(threshold)
  const [domain, setDomain] = useState(settings?.domain ?? '')
  const [school, setSchool] = useState(settings?.school ?? '')
  const [run, busy] = useAction()
  const save = event => { event.preventDefault(); run(() => saveSettings({ school: school.trim(), threshold: Number(limit), domain: domain.trim().replace(/^.*@/, '').toLowerCase() }), 'The settings are saved.') }
  return (
    <>
      <Head title="Settings">These apply to everyone.</Head>
      <form className="card form" style={{ maxWidth: 620 }} onSubmit={save}>
        <Field label="Name of the university" maxLength={80} value={school} onChange={event => setSchool(event.target.value)} hint="Shown at the bottom of the first page." />
        <Field label={`Similarity limit: ${limit}%`} type="range" min={10} max={90} step={5} value={limit} onChange={event => setLimit(event.target.value)} hint="A project at or above this limit shows up under Integrity." />
        <Field label="Email ending for new accounts (optional)" placeholder="university.edu" maxLength={60} pattern="@?[A-Za-z0-9.\-]+\.[A-Za-z]{2,}" value={domain} onChange={event => setDomain(event.target.value)} hint="If you fill this in, only people with this email ending can join, and they have to click a link in an email first." />
        <div><Button type="submit" disabled={busy}>Save the settings</Button></div>
      </form>
    </>
  )
}
