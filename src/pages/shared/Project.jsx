import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { FolderOpen, PencilSimple, Trash } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { date, dateTime, GRADES } from '../../lib/format'
import { Avatar, Badge, Button, Choices, Confirm, Empty, Field, Head, StatusBadge, useAction } from '../../components/ui'
import { OpenFile, Report, Similar, Way } from '../../components/projects'

export function Project() {
  const { id } = useParams()
  const { me, projects, courses, users, reviews, checks, flagOf, threshold, removeProject, checkAgain } = useCampus()
  const { state: came } = useLocation()
  const go = useNavigate()
  const [asking, setAsking] = useState(false)
  const [run] = useAction()
  const project = projects?.[id] && { id, ...projects[id] }
  const course = courses?.[project?.course]
  const owner = project?.owner === me.id
  const staff = me.role === 'admin' || (me.role === 'teacher' && course?.teacher === me.id)
  const loaded = checks !== undefined

  useEffect(() => { if (staff && loaded && project?.file) checkAgain(project).catch(() => {}) // the number stays as it was
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, staff, loaded, project?.version])

  if (!project) return <><Head title="Project" /><div className="card"><Empty icon={FolderOpen} title="This project is not here" action={<Button to="/explore">Explore projects</Button>}>It may have been removed.</Empty></div></>

  const review = reviews?.[id]
  const flag = me.role !== 'student' ? flagOf(project) : null
  const person = users?.[project.owner]
  const canEdit = owner && ['topic', 'topic-approved', 'submitted', 'changes'].includes(project.status)
  const sent = came?.sent

  return (
    <>
      <Head title={project.title} action={<StatusBadge status={project.status} />}>{course ? `${course.code} ${course.name}` : 'This course was removed'}</Head>
      {owner && sent && <p className={`note ${sent.score >= threshold ? 'amber' : 'green'}`}>{sent.score >= threshold ? `Your file is in, but ${sent.score}% of it is like earlier projects. An admin will look at it. If the text is quoted, say so in the report and send a new version.` : `Your file is in. ${sent.score}% of it is like earlier projects, which is below the limit.`}</p>}
      <div className="two">
        <div className="stack">
          <section className="card">
            {(owner || staff) && <Way project={project} />}
            <p style={{ fontSize: '1.05rem' }}>{project.summary}</p>
            {project.tags && <div className="tags">{project.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</div>}
            <p className="meta"><span>Semester {project.semester}</span><span>Sent {dateTime(project.submitted)}</span>{project.version > 1 && <span>Version {project.version}</span>}</p>
            {(owner || staff) && project.file && <div className="row"><OpenFile project={project} /><span className="small soft" style={{ overflowWrap: 'anywhere' }}>{project.file.name}</span></div>}
            {canEdit && <div className="row"><Button to={`/student/submit/${id}`} look={project.status === 'submitted' || project.status === 'topic' ? 'plain' : 'main'}><PencilSimple size={18} aria-hidden="true" />{project.file ? 'Send a new version' : 'Add the file'}</Button><Button look="red" onClick={() => setAsking(true)}><Trash size={18} aria-hidden="true" />Delete</Button></div>}
            {!canEdit && me.role === 'admin' && <div><Button look="red" onClick={() => setAsking(true)}><Trash size={18} aria-hidden="true" />Delete this project</Button></div>}
          </section>
          {(owner || staff) && project.file && <section className="card"><h2>Similarity report</h2><Similar project={project} />{staff ? <Report project={project} /> : <Sources project={project} />}</section>}
        </div>
        <div className="stack">
          {flag && <p className={`note ${flag === 'cleared' ? 'green' : 'red'}`}>{{ open: 'An admin still has to look at the similarity.', cleared: 'An admin looked at the similarity and it is fine.', confirmed: 'An admin confirmed that parts were copied.' }[flag]}</p>}
          {review && (owner || staff) && <section className="card"><div className="row apart"><h2>Result</h2>{review.grade && <Badge tone="green">Grade {review.grade}</Badge>}</div><p style={{ whiteSpace: 'pre-wrap' }}>{review.feedback}</p><p className="small soft">{users?.[review.by]?.name}, {date(review.at)}</p></section>}
          {staff && <ReviewForm key={`${id}${project.version}${project.status}`} project={project} review={review} />}
          <section className="card">
            <h2>Made by</h2>
            <div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={person?.name ?? '?'} /><div><b>{person?.name ?? 'Someone who left'}</b><p className="small soft">{person ? `${person.department}, semester ${person.semester}` : ''}</p></div></div>
            {person && !owner && <div><Button look="plain" to={`/people/${project.owner}`}>See profile</Button></div>}
            {!owner && me.role === 'student' && <p className="small soft">Want to know more? The file stays private, but you can ask in the <Link to="/help">help forum</Link>.</p>}
          </section>
        </div>
      </div>
      {asking && <Confirm title="Delete this project?" yes="Delete it" onClose={() => setAsking(false)} onYes={() => { go(owner ? '/student/projects' : '/admin/submissions'); run(() => removeProject(project), 'The project is deleted.') }}>The file, the report and the feedback go with it. This cannot be undone.</Confirm>}
    </>
  )
}

function Sources({ project }) {
  const { checks, projects } = useCampus()
  const found = Object.entries(checks?.[project.id]?.matches ?? {}).filter(([id]) => projects[id]).sort((a, b) => b[1] - a[1])
  if (!found.length) return null
  return <ul className="lines">{found.map(([id, share]) => <li key={id}><div className="row apart"><Link className="title" to={`/project/${id}`}>{projects[id].title}</Link><b className="num">{share}%</b></div></li>)}</ul>
}

function ReviewForm({ project, review }) {
  const { review: save } = useCampus()
  const [open, setOpen] = useState(['submitted', 'topic'].includes(project.status))
  const [status, setStatus] = useState(project.file ? 'approved' : 'topic-approved')
  const [grade, setGrade] = useState(review?.grade ?? '')
  const [feedback, setFeedback] = useState('')
  const [problem, setProblem] = useState({})
  const [run, busy] = useAction()
  if (!open) return project.status === 'topic-approved' ? null : <Button look="plain" onClick={() => { setFeedback(review?.feedback ?? ''); setOpen(true) }}>Change the result</Button>

  const send = event => {
    event.preventDefault()
    const found = { grade: status === 'approved' && !grade && 'Choose a grade.', feedback: feedback.trim().length < 5 && 'Write a sentence the student can use.' }
    setProblem(found)
    if (!found.grade && !found.feedback) run(() => save(project, { status, grade: status === 'approved' ? grade : null, feedback: feedback.trim() }), 'The student can see it now.')
  }
  return (
    <form className="card form" onSubmit={send} noValidate>
      <h2>{project.file ? 'Review' : 'Answer the topic'}</h2>
      <Choices legend="Decision" name="status" value={status} onChange={setStatus} options={project.file ? [['approved', 'Approve'], ['changes', 'Ask for changes'], ['rejected', 'Reject']] : [['topic-approved', 'Approve topic'], ['changes', 'Ask for changes'], ['rejected', 'Reject']]} />
      {status === 'approved' && <Field label="Grade" as="select" value={grade} onChange={event => setGrade(event.target.value)} error={problem.grade}><option value="">Choose</option>{GRADES.map(mark => <option key={mark}>{mark}</option>)}</Field>}
      <Field label="Feedback" as="textarea" maxLength={1500} value={feedback} onChange={event => setFeedback(event.target.value)} error={problem.feedback} hint="Say what works, and what to do next." />
      <div><Button type="submit" disabled={busy}>Send to the student</Button></div>
    </form>
  )
}
