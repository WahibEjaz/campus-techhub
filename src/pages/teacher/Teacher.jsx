import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, ClipboardText, DownloadSimple } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { csv, saveAs } from '../../lib/files'
import { ago, date, left, list, newest, plural, STATUS } from '../../lib/format'
import { Badge, Button, Empty, Field, Head, StatusBadge, useAction } from '../../components/ui'
import { Similar } from '../../components/projects'
import { Pick, Search } from '../shared/Shared'

// The courses this teacher has, and what was sent in for them
function useTeaching() {
  const { me, courses, projects } = useCampus()
  return useMemo(() => {
    const mine = list(courses).filter(course => course.teacher === me.id).sort((a, b) => a.deadline - b.deadline)
    const ids = new Set(mine.map(course => course.id))
    return { mine, sent: list(projects).filter(project => ids.has(project.course)).sort(newest('submitted')) }
  }, [me.id, courses, projects])
}
const waits = project => ['submitted', 'topic'].includes(project.status)

export function ProjectTable({ projects, empty, short }) {
  const { courses, nameOf, reviews } = useCampus()
  if (!projects.length) return empty
  return (
    <div className="tablebox" tabIndex={0} role="region" aria-label="Projects">
      <table>
        <thead><tr><th>Project</th><th>Student</th><th>Course</th><th>Sent</th>{!short && <th>Similar</th>}<th>Status</th>{!short && <th>Grade</th>}</tr></thead>
        <tbody>{projects.map(project => (
          <tr key={project.id}>
            <td style={{ minWidth: 200 }}><Link to={`/project/${project.id}`}>{project.title}</Link></td><td>{nameOf(project.owner)}</td><td style={{ whiteSpace: 'nowrap' }}>{courses?.[project.course]?.code ?? 'Removed'}</td>
            <td style={{ whiteSpace: 'nowrap' }}>{date(project.submitted)}</td>{!short && <td><Similar project={project} short /></td>}<td><StatusBadge status={project.status} /></td>{!short && <td>{reviews?.[project.id]?.grade ?? ''}</td>}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export function Dashboard() {
  const { me, reviews, nameOf, checks, threshold } = useCampus()
  const { mine, sent } = useTeaching()
  const waiting = sent.filter(waits).sort((a, b) => a.submitted - b.submitted)
  const high = sent.filter(project => (checks?.[project.id]?.score ?? 0) >= threshold)
  return (
    <>
      <Head title={`Hello, ${me.name.split(' ')[0]}`} action={waiting.length > 0 && <Button to={`/project/${waiting[0].id}`}>Review the oldest one</Button>}>{waiting.length ? `${plural(waiting.length, 'project')} ${waiting.length === 1 ? 'waits' : 'wait'} for your review.` : 'You have reviewed everything.'}</Head>
      <div className="facts">
        <Link to="/teacher/reviews"><b className="num">{waiting.length}</b><span className="soft">To review</span></Link>
        <Link to="/teacher/reviews?show=all"><b className="num">{sent.length}</b><span className="soft">Projects sent in</span></Link>
        <Link to="/teacher/courses"><b className="num">{mine.length}</b><span className="soft">Courses</span></Link>
        <div><b className="num">{high.length}</b><span className="soft">Above the {threshold}% limit</span></div>
      </div>
      <div className="two">
        <section className="card">
          <div className="row apart"><h2>Waiting for you</h2><Link to="/teacher/reviews">See all</Link></div>
          {waiting.length ? <ul className="lines">{waiting.slice(0, 6).map(project => (
            <li key={project.id}><div className="row apart"><Link className="title" to={`/project/${project.id}`}>{project.title}</Link>{project.file ? <Similar project={project} short /> : <Badge tone="blue">Topic</Badge>}</div><span className="meta"><span>{nameOf(project.owner)}</span><span>{ago(project.submitted)}</span></span></li>
          ))}</ul> : <Empty icon={ClipboardText} title="All done">New projects show up here.</Empty>}
        </section>
        <section className="card">
          <h2>Deadlines</h2>
          {mine.length ? <ul className="lines">{mine.map(course => <li key={course.id}><div className="row apart"><Link className="title" to={`/teacher/courses/${course.id}`}>{course.name}</Link><Badge tone={course.deadline > Date.now() ? 'blue' : ''}>{left(course.deadline)}</Badge></div><span className="meta"><span>{plural(sent.filter(project => project.course === course.id).length, 'project')}</span><span>{sent.filter(project => project.course === course.id && reviews?.[project.id]?.grade).length} graded</span></span></li>)}</ul> : <p className="soft">An admin gives you your courses.</p>}
        </section>
      </div>
    </>
  )
}

export function Reviews() {
  const { mine, sent } = useTeaching()
  const { nameOf } = useCampus()
  const [show, setShow] = useState(new URLSearchParams(location.search).get('show') === 'all' ? '' : 'waiting')
  const [course, setCourse] = useState('')
  const [search, setSearch] = useState('')
  const found = sent.filter(project => (!show || (show === 'waiting' ? waits(project) : project.status === show)) && (!course || project.course === course) && `${project.title} ${nameOf(project.owner)}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <Head title="Reviews">Projects from your courses.</Head>
      <div className="row"><Search label="Search by title or student" value={search} onChange={setSearch} /><Pick label="Every status" value={show} onChange={setShow} options={[['waiting', 'Waiting for you'], ...['changes', 'approved', 'rejected', 'topic-approved'].map(id => [id, STATUS[id].label])]} /><Pick label="All your courses" value={course} onChange={setCourse} options={mine.map(({ id, code }) => [id, code])} /></div>
      <section className="card"><ProjectTable projects={found} empty={<Empty icon={ClipboardText} title={show === 'waiting' && !search ? 'All done' : 'Nothing found'}>{show === 'waiting' && !search ? 'Nothing waits for your review.' : 'Try another search.'}</Empty>} /></section>
    </>
  )
}

export function Courses() {
  const { mine, sent } = useTeaching()
  return (
    <>
      <Head title="Courses">Set the deadline and say what students have to send in.</Head>
      {mine.length ? <div className="cards">{mine.map(course => (
        <article key={course.id} className="card">
          <div className="row apart"><span className="small soft">{course.code}, semester {course.semester}</span><Badge tone={course.deadline > Date.now() ? 'blue' : ''}>{left(course.deadline)}</Badge></div>
          <Link className="title" to={`/teacher/courses/${course.id}`}>{course.name}</Link>
          <p className="soft">{course.brief || 'No instructions yet.'}</p>
          <p className="meta"><span>{plural(sent.filter(project => project.course === course.id).length, 'project')}</span><span>Until {date(course.deadline)}</span></p>
        </article>
      ))}</div> : <div className="card"><Empty icon={BookOpen} title="No courses yet">An admin gives you your courses.</Empty></div>}
    </>
  )
}

const forInput = at => { const day = new Date(at); return new Date(at - day.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }

export function Course() {
  const { id } = useParams()
  const { courses, reviews, checks, saveCourseDetails, nameOf } = useCampus()
  const { mine, sent } = useTeaching()
  const course = mine.find(found => found.id === id) && courses[id]
  const [form, setForm] = useState({ deadline: course ? forInput(course.deadline) : '', brief: course?.brief ?? '' })
  const [run, busy] = useAction()
  if (!course) return <><Head title="Course" /><p className="note amber">This is not one of your courses. <Link to="/teacher/courses">Your courses</Link></p></>
  const projects = sent.filter(project => project.course === id)
  const save = event => { event.preventDefault(); const deadline = new Date(form.deadline).getTime(); if (deadline) run(() => saveCourseDetails(id, { deadline, brief: form.brief.trim() }), 'The course is saved.') }
  const download = () => saveAs(`${course.code}-grades.csv`, csv([['Student', 'Project', 'Status', 'Grade', 'Similar %', 'Sent in'], ...projects.map(project => [nameOf(project.owner), project.title, STATUS[project.status].label, reviews?.[project.id]?.grade, checks?.[project.id]?.score, date(project.submitted)])]))
  return (
    <>
      <Head title={course.name} action={projects.length > 0 && <Button look="plain" onClick={download}><DownloadSimple size={19} aria-hidden="true" />Download grades</Button>}>{course.code}, semester {course.semester}</Head>
      <div className="two">
        <section className="card"><h2>{plural(projects.length, 'project')}</h2><ProjectTable projects={projects} empty={<Empty icon={ClipboardText} title="Nothing sent in yet">Students see this course under My courses.</Empty>} /></section>
        <form className="card form" onSubmit={save}>
          <h2>Instructions</h2>
          <Field label="Deadline" type="datetime-local" required value={form.deadline} onChange={event => setForm({ ...form, deadline: event.target.value })} hint="After this time nothing can be sent in." />
          <Field label="What to send in" as="textarea" maxLength={600} value={form.brief} onChange={event => setForm({ ...form, brief: event.target.value })} />
          <div><Button type="submit" disabled={busy}>Save the course</Button></div>
        </form>
      </div>
    </>
  )
}
