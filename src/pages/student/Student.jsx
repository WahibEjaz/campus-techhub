import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BookOpen, CheckCircle, FileArrowUp, FolderOpen, Lifebuoy, Plus } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { ACCEPT, readFile } from '../../lib/files'
import { ago, date, left, LEVELS, list, newest, plural, size } from '../../lib/format'
import { Badge, Button, Choices, Empty, Field, Head, StatusBadge, Track, useAction } from '../../components/ui'
import { Similar, Way } from '../../components/projects'

const useMine = () => {
  const { me, projects } = useCampus()
  return useMemo(() => list(projects).filter(project => project.owner === me.id).sort(newest('submitted')), [projects, me.id])
}
const useMyCourses = () => {
  const { me, courses } = useCampus()
  return useMemo(() => list(courses).sort((a, b) => (b.semester === me.semester) - (a.semester === me.semester) || a.deadline - b.deadline), [courses, me.semester])
}

export function Dashboard() {
  const { me, reviews, help, nameOf } = useCampus()
  const mine = useMine()
  const courses = useMyCourses().filter(course => course.deadline > Date.now())
  const questions = list(help).filter(question => question.status === 'open' && question.by !== me.id).sort((a, b) => ((me.skills?.[b.topic] ?? 0) > 0) - ((me.skills?.[a.topic] ?? 0) > 0) || b.at - a.at)
  const skills = Object.entries(me.skills ?? {}).sort((a, b) => b[1] - a[1])
  const act = mine.filter(project => ['changes', 'topic-approved'].includes(project.status))

  return (
    <>
      <Head title={`Hello, ${me.name.split(' ')[0]}`} action={<Button to="/student/submit"><Plus size={19} weight="bold" aria-hidden="true" />Send in a project</Button>}>
        {act.length ? `${plural(act.length, 'project')} ${act.length === 1 ? 'needs' : 'need'} something from you.` : 'Nothing is waiting for you right now.'}
      </Head>
      <div className="facts">
        <Link to="/student/projects"><b className="num">{mine.length}</b><span className="soft">Projects</span></Link>
        <Link to="/student/projects"><b className="num">{mine.filter(project => project.status === 'approved').length}</b><span className="soft">Approved</span></Link>
        <Link to="/student/courses"><b>{courses[0] ? left(courses[0].deadline).replace(' left', '') : 'None'}</b><span className="soft">Next deadline{courses[0] && `, ${courses[0].code}`}</span></Link>
        <Link to="/help"><b className="num">{questions.length}</b><span className="soft">Open questions</span></Link>
      </div>
      <div className="two">
        <section className="card">
          <div className="row apart"><h2>Your projects</h2><Link to="/student/projects">See all</Link></div>
          {mine.length ? (
            <ul className="lines">
              {mine.slice(0, 4).map(project => (
                <li key={project.id} style={{ gap: 10 }}>
                  <div className="row apart"><Link className="title" to={`/project/${project.id}`}>{project.title}</Link>{reviews?.[project.id]?.grade ? <Badge tone="green">Grade {reviews[project.id].grade}</Badge> : <StatusBadge status={project.status} />}</div>
                  <Way project={project} />
                </li>
              ))}
            </ul>
          ) : <Empty icon={FolderOpen} title="No projects yet" action={<Button to="/student/submit">Send in your first one</Button>}>You can start with only a topic, and add the file later.</Empty>}
        </section>
        <div className="stack">
          <section className="card">
            <div className="row apart"><h2>Your skills</h2><Link to="/account">Edit</Link></div>
            {skills.length ? (
              <ul className="bars">{skills.slice(0, 5).map(([skill, level]) => <li key={skill} style={{ gridTemplateColumns: 'minmax(80px, 1fr) 1fr 96px' }}><span>{skill}</span><Track value={level * 25} /><span className="small soft">{LEVELS[level - 1]}</span></li>)}</ul>
            ) : <p className="soft">Add what you can do, so others find you when they need help.</p>}
          </section>
          <section className="card">
            <h2>Can you help?</h2>
            {questions.length ? <ul className="lines">{questions.slice(0, 3).map(question => <li key={question.id}><Link className="title" to={`/help/${question.id}`}>{question.title}</Link><span className="meta"><span>{nameOf(question.by)}</span><span>{ago(question.at)}</span><Badge>{question.topic}</Badge></span></li>)}</ul> : <p className="soft">There are no open questions.</p>}
          </section>
        </div>
      </div>
    </>
  )
}

export function Projects() {
  const { courses, reviews } = useCampus()
  const mine = useMine()
  return (
    <>
      <Head title="My projects" action={<Button to="/student/submit"><Plus size={19} weight="bold" aria-hidden="true" />Send in a project</Button>}>Everything you sent in, with the result.</Head>
      {mine.length ? mine.map(project => (
        <article key={project.id} className="card">
          <div className="row apart"><h2><Link to={`/project/${project.id}`}>{project.title}</Link></h2><div className="row">{reviews?.[project.id]?.grade && <Badge tone="green">Grade {reviews[project.id].grade}</Badge>}<StatusBadge status={project.status} /></div></div>
          <Way project={project} />
          <p className="meta"><span>{courses[project.course]?.code} {courses[project.course]?.name}</span><span>Sent {date(project.submitted)}</span>{project.version > 1 && <span>Version {project.version}</span>}{project.file && <span className="row" style={{ gap: 6 }}>Similar: <Similar project={project} short /></span>}</p>
          {reviews?.[project.id]?.feedback && <p className="speech">{reviews[project.id].feedback}</p>}
          {['changes', 'topic-approved', 'topic'].includes(project.status) && <div><Button look={project.status === 'topic' ? 'plain' : 'main'} to={`/student/submit/${project.id}`}>{project.status === 'changes' ? 'Send a new version' : 'Add the file'}</Button></div>}
        </article>
      )) : <div className="card"><Empty icon={FolderOpen} title="No projects yet" action={<Button to="/student/submit">Send in your first one</Button>}>Each project stays here after the semester ends.</Empty></div>}
    </>
  )
}

export function Courses() {
  const { me, nameOf } = useCampus()
  const mine = useMine()
  const courses = useMyCourses()
  return (
    <>
      <Head title="My courses">Courses of semester {me.semester} come first.</Head>
      {courses.length ? <div className="cards">
        {courses.map(course => {
          const sent = mine.find(project => project.course === course.id)
          const open = course.deadline > Date.now()
          return (
            <article key={course.id} className="card">
              <div className="row apart"><span className="small soft">{course.code}, semester {course.semester}</span><Badge tone={open ? (course.deadline - Date.now() < 5 * 86400000 ? 'amber' : 'blue') : ''}>{left(course.deadline)}</Badge></div>
              <h2>{course.name}</h2>
              <p className="soft">{course.brief || 'The teacher has not written what to send in yet.'}</p>
              <p className="meta"><span>{nameOf(course.teacher)}</span><span>Until {date(course.deadline)}</span></p>
              <div style={{ marginTop: 'auto' }}>{sent ? <Button look="plain" to={`/project/${sent.id}`}><CheckCircle size={19} weight="duotone" aria-hidden="true" />See your project</Button> : open ? <Button to={`/student/submit?course=${course.id}`}>Send in a project</Button> : <span className="soft">The deadline has passed.</span>}</div>
            </article>
          )
        })}
      </div> : <div className="card"><Empty icon={BookOpen} title="No courses yet">An admin adds the courses. Come back a bit later.</Empty></div>}
    </>
  )
}

export function Submit() {
  const { id } = useParams()
  const { projects, me } = useCampus()
  const project = id ? projects?.[id] && { id, ...projects[id] } : null
  if (id && (!project || project.owner !== me.id || ['approved', 'rejected'].includes(project.status))) return <><Head title="Send in a project" /><p className="note amber">This project cannot be changed any more. <Link to="/student/projects">Back to your projects</Link></p></>
  return <SubmitForm key={id} project={project} />
}

function SubmitForm({ project }) {
  const { sendProject, nameOf, threshold } = useCampus()
  const courses = useMyCourses().filter(course => course.deadline > Date.now() || course.id === project?.course)
  const [params] = useSearchParams()
  const go = useNavigate()
  const [kind, setKind] = useState('file')
  const [form, setForm] = useState({ title: project?.title ?? '', summary: project?.summary ?? '', tags: project?.tags?.join(', ') ?? '', course: project?.course ?? params.get('course') ?? '' })
  const [file, setFile] = useState(null)
  const [problem, setProblem] = useState({})
  const [reading, setReading] = useState(false)
  const [run, busy] = useAction()
  const course = courses.find(({ id }) => id === form.course)
  const set = key => event => { setForm({ ...form, [key]: event.target.value }); setProblem({ ...problem, [key]: null }) }

  async function choose(picked) {
    if (!picked) return
    setReading(true)
    try { setFile(await readFile(picked)); setProblem({ ...problem, file: null }) } catch (error) { setFile(null); setProblem({ ...problem, file: error.message }) }
    setReading(false)
  }

  async function send(event) {
    event.preventDefault()
    const found = {
      title: form.title.trim().length < 5 && 'Write a title with at least 5 letters.',
      summary: form.summary.trim().length < 20 && 'Say in a sentence or two what it does.',
      course: !course ? 'Choose the course.' : course.deadline < Date.now() && 'The deadline of this course has passed.',
      file: kind === 'file' && !file && (problem.file || 'Add the file.'),
    }
    setProblem(found)
    const first = Object.keys(found).find(key => found[key])
    if (first) { event.target.querySelector(`[name=${first}]`)?.focus(); return }
    const tags = [...new Set(form.tags.split(',').map(tag => tag.trim().slice(0, 24)).filter(Boolean))].slice(0, 6)
    const sent = await run(() => sendProject({ project, title: form.title.trim(), summary: form.summary.trim(), tags, course: form.course, file: kind === 'file' ? file : null }), kind === 'file' ? 'Your project is in.' : 'Your topic is with the teacher.')
    if (sent) go(`/project/${sent.projectId}`, { state: { sent: sent.result } })
  }

  return (
    <>
      <Head title={project?.file ? 'Send a new version' : project ? 'Add the file' : 'Send in a project'}>The file is compared with earlier projects as soon as you send it.</Head>
      <form className="two" onSubmit={send} noValidate>
        <div className="card form">
          {!project && <Choices legend="What do you want to send?" name="kind" value={kind} onChange={setKind} options={[['file', 'The project'], ['topic', 'Only the topic']]} />}
          <Field label="Title" name="title" maxLength={90} value={form.title} onChange={set('title')} error={problem.title} />
          <Field label="What does it do?" as="textarea" name="summary" maxLength={300} style={{ minHeight: 90 }} value={form.summary} onChange={set('summary')} error={problem.summary} hint="Everyone on the portal can read the title and this text." />
          <Field label="Course" as="select" name="course" value={form.course} onChange={set('course')} error={problem.course} disabled={!!project}>
            <option value="">Choose a course</option>
            {courses.map(({ id, code, name }) => <option key={id} value={id}>{code} {name}</option>)}
          </Field>
          <Field label="Topics (optional)" name="tags" maxLength={150} value={form.tags} onChange={set('tags')} hint="Separate them with commas, for example React, Maps" />
          {kind === 'file' && (
            <div className="field">
              <label htmlFor="file">File</label>
              <div className="drop" onDragOver={event => event.currentTarget.classList.add('over')} onDragLeave={event => event.currentTarget.classList.remove('over')} onDrop={event => event.currentTarget.classList.remove('over')}>
                <FileArrowUp size={34} weight="duotone" aria-hidden="true" />
                <b>{reading ? 'Reading the file…' : file ? file.name : 'Drop the file here, or click to choose it'}</b>
                <span className="small soft">{file ? `${size(file.size)}, ${file.text ? `${plural(file.text.split(/\s+/).length, 'word')} found` : 'no text found, so it cannot be compared'}` : 'PDF, Word, PowerPoint, text, code or ZIP. Up to 2 MB.'}</span>
                <input id="file" name="file" type="file" accept={ACCEPT} aria-describedby={problem.file ? 'file-problem' : undefined} onChange={event => choose(event.target.files[0])} />
              </div>
              {problem.file && <span className="bad" id="file-problem">{problem.file}</span>}
            </div>
          )}
          <div className="row"><Button type="submit" disabled={busy || reading}>{busy ? 'Sending…' : kind === 'file' ? 'Send it in' : 'Send the topic'}</Button><Button look="quiet" to="/student/projects">Cancel</Button></div>
        </div>
        <div className="stack">
          {course && <section className="card"><h2>{course.name}</h2><p>{course.brief || 'The teacher has not written what to send in yet.'}</p><p className="meta"><span>{nameOf(course.teacher)}</span><span>Until {date(course.deadline)}</span></p></section>}
          <section className="card"><h2>How the check works</h2><p className="soft">The text in your file is compared with every project that is already here. From {threshold}% on, an admin looks at it before the grade counts. Quotes and your own earlier work can raise the number, so a high number alone is no proof.</p><p className="soft">Only you, your teacher and the admins can open the file.</p></section>
          <section className="card"><h2>Stuck?</h2><p className="soft">Ask in the forum. Someone has probably had the same problem.</p><div><Button look="plain" to="/help"><Lifebuoy size={19} aria-hidden="true" />Open the help forum</Button></div></section>
        </div>
      </form>
    </>
  )
}
