// Parts that show a project, used by every role
import { Link } from 'react-router-dom'
import { CaretRight, Download, FileText } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useCampus } from '../data/campus'
import { mark } from '../lib/similarity'
import { saveAs } from '../lib/files'
import { date, size } from '../lib/format'
import { Badge, Button, StatusBadge, Track, useAction } from './ui'

// Four steps from the idea to the result
export function Way({ project }) {
  const { status } = project
  const topic = status === 'topic' ? 'wait' : 'done'
  const sent = ['topic', 'topic-approved'].includes(status) ? '' : 'done'
  const review = { submitted: 'wait', changes: 'done', approved: 'done', rejected: 'done' }[status] ?? ''
  const result = { changes: 'wait', approved: 'good', rejected: 'bad' }[status] ?? ''
  const words = { changes: 'Changes needed', approved: 'Approved', rejected: 'Rejected' }[status] ?? 'Result'
  return <ol className="way" aria-label="Progress"><li className={topic}>Topic</li><li className={sent}>Sent in</li><li className={review}>In review</li><li className={result}>{words}</li></ol>
}

export function Similar({ project, short }) {
  const { checks, threshold } = useCampus()
  const check = checks?.[project.id]
  if (!check) return short ? <span className="soft">Not checked</span> : null
  const high = check.score >= threshold
  if (short) return <Badge tone={high ? 'red' : check.score > 15 ? 'amber' : 'green'}>{check.score}%<span className="hide"> similar</span></Badge>
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="row apart"><b>Similar to earlier projects</b><b className="num">{check.score}%</b></div>
      <Track value={check.score} tone={high ? 'red' : 'green'} />
      <p className="small soft">{high ? `Above the limit of ${threshold}%, so an admin looks at it.` : `Below the limit of ${threshold}%.`}</p>
    </div>
  )
}

export function ProjectCard({ project }) {
  const { courses, nameOf } = useCampus()
  return (
    <article className="card">
      <div className="row apart"><span className="small soft">{courses?.[project.course]?.code ?? 'Old course'}</span>{project.status !== 'approved' && <StatusBadge status={project.status} />}</div>
      <Link className="title" to={`/project/${project.id}`}>{project.title}</Link>
      <p className="soft">{project.summary}</p>
      {project.tags && <div className="tags">{project.tags.map(tag => <Badge key={tag}>{tag}</Badge>)}</div>}
      <p className="meta" style={{ marginTop: 'auto' }}><Link to={`/people/${project.owner}`}>{nameOf(project.owner)}</Link><span>{date(project.submitted)}</span></p>
    </article>
  )
}

export function OpenFile({ project }) {
  const { read } = useCampus()
  const [run, busy] = useAction()
  const open = async () => { const file = await read(`files/${project.id}`); if (!file) throw new Error('no file'); saveAs(project.file.name, file.data) }
  return <Button look="plain" disabled={busy} onClick={() => run(open)}><Download size={19} aria-hidden="true" />Download file ({size(project.file.size)})</Button>
}

// Shows which sentences also appear in the project it was compared with
export function Report({ project }) {
  const { checks, projects, nameOf, read } = useCampus()
  const matches = useMemo(() => Object.entries(checks?.[project.id]?.matches ?? {}).filter(([id]) => projects[id]).sort((a, b) => b[1] - a[1]), [checks, project.id, projects])
  const [picked, setPicked] = useState(null)
  const other = matches.some(([id]) => id === picked) ? picked : matches[0]?.[0]
  const [texts, setTexts] = useState({})
  useEffect(() => {
    let gone = false
    Promise.all([read(`texts/${project.id}`), other ? read(`texts/${other}`) : '']).then(([mine, theirs]) => { if (!gone) setTexts({ mine, theirs, other }) }).catch(() => { if (!gone) setTexts({ mine: null }) })
    return () => { gone = true }
  }, [project.id, project.version, other, read])

  if (texts.mine === undefined) return <p className="soft">Reading the file…</p>
  if (!texts.mine) return <p className="note amber">No text could be read from this file, so it was not compared. This happens with scanned pages and pictures. Open the file to check it yourself.</p>
  const parts = texts.theirs && texts.other === other ? mark(texts.mine, texts.theirs) : [{ text: texts.mine }]
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {matches.length > 0 ? (
        <ul className="lines">
          {matches.map(([id, share]) => (
            <li key={id}>
              <div className="row apart"><Link className="title" to={`/project/${id}`}>{projects[id].title}</Link><b className="num">{share}%</b></div>
              <div className="row apart"><span className="meta"><span>{nameOf(projects[id].owner)}</span><span>{date(projects[id].submitted)}</span></span>
                {matches.length > 1 && (other === id ? <span className="small soft">Shown below</span> : <button type="button" className="btn quiet" onClick={() => setPicked(id)}>Show the same parts<CaretRight size={15} aria-hidden="true" /></button>)}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="note green">No earlier project has the same sentences.</p>}
      <div>
        <h3 className="row" style={{ marginBottom: 8 }}><FileText size={19} weight="duotone" aria-hidden="true" />Text in the file</h3>
        {matches.length > 0 && <p className="small soft" style={{ marginBottom: 8 }}>The marked parts are also in <b>{projects[other]?.title}</b>.</p>}
        <div className="paper" tabIndex={0} role="region" aria-label="Text in the file">{parts.map((part, i) => (part.same ? <mark key={i}>{part.text}</mark> : part.text))}</div>
      </div>
    </div>
  )
}
