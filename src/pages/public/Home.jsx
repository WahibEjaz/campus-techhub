import { useEffect, useMemo, useRef, useState } from 'react'
import { Check } from '@phosphor-icons/react'
import { useCampus } from '../../data/campus'
import { Theme } from '../../components/Layout'
import { Brand, Button, Field, Track } from '../../components/ui'
import { compare, fingerprint, mark, pack } from '../../lib/similarity'
import { DemoButtons } from './Gate'

const EARLIER = 'Taking attendance by calling names uses about seven minutes of every lecture. This project uses a camera at the classroom door to recognise registered students and mark them present. The teacher gets a list to correct before it is saved.'
const NEW = 'Our project saves time in class. This project uses a camera at the classroom door to recognise registered students and mark them present. We also added a page for parents.'

const ROLES = [
  ['student', 'Student', 'Send in your work and see where it is', ['Send in a topic or a finished project for each course', 'See the similarity result right away, before the teacher does', 'Get the grade and the feedback in one place', 'Show your skills and ask for help in the forum']],
  ['teacher', 'Teacher', 'Review with the facts next to it', ['Read the file with copied parts marked', 'Approve, reject or ask for changes, with a grade and feedback', 'Set the deadline and say what to send in', 'Download the grades of a course as a spreadsheet']],
  ['admin', 'Admin', 'Keep it fair and running', ['Decide about projects above the similarity limit', 'Open teacher accounts, change roles, block accounts', 'Add courses and give them to teachers', 'Download reports about projects and students']],
]

export default function Home() {
  useEffect(() => { document.title = 'Campus TechHub | One home for semester projects' }, [])
  return (
    <div className="home">
      <a className="skip" href="#main">Skip to the page</a>
      <header><div className="wrap"><Brand /><nav aria-label="Main"><a href="#check">The check</a><a href="#roles">For whom</a><a href="#about">About</a><Theme /><Button to="/login">Log in</Button></nav></div></header>
      <main id="main">
        <section className="hero">
          <div className="wrap">
            <div className="hero-text">
              <h1>Semester projects deserve better than a USB stick</h1>
              <p className="lead">Campus TechHub collects them, compares them with earlier work, and keeps them for the students who come next.</p>
              <div style={{ display: 'grid', gap: 10, maxWidth: 440 }}><b>Open the demo as</b><DemoButtons /></div>
            </div>
            <img className="shot" src="/images/student.webp" width="1200" height="800" alt="The student dashboard with projects, their progress and open questions" fetchPriority="high" />
          </div>
        </section>
        <Bench />
        <Roles />
        <section className="part tint" id="about">
          <div className="wrap story">
            <div>
              <h2 style={{ marginBottom: 18 }}>Where it comes from</h2>
              <p className="lead">Every semester each class builds projects. Most of them disappear after the grade, and the same ideas come back a year later. Nobody can tell if a project is new, because nobody can look at the old ones.</p>
              <p className="lead">Three BSIT students at the Superior University in Lahore chose this as their final year project for the session 2022 to 2026. They wrote the report, drew the diagrams and designed the login page. Wahib Ejaz, who led the group, built this web app from that report.</p>
            </div>
            <dl>
              <div><dt>Who can open a file</dt><dd>The student who sent it, the teacher of the course, and the admins. Nobody else.</dd></div>
              <div><dt>What the check cannot do</dt><dd>It finds the same sentences, not the same idea. Rewritten or translated text gets through, so a person always decides.</dd></div>
              <div><dt>Built with</dt><dd>React and Firebase. The login and the permissions are checked by the database, not only by the page.</dd></div>
            </dl>
          </div>
        </section>
      </main>
      <footer><div className="wrap"><span>Campus TechHub, a final year project. Not an official site of the university.</span><span><a href="https://github.com/WahibEjaz/campus-techhub">Code on GitHub</a>, <a href="https://wahibejaz.vercel.app">Wahib Ejaz</a></span></div></footer>
    </div>
  )
}

function Bench() {
  const [earlier, setEarlier] = useState(EARLIER)
  const [text, setText] = useState(NEW)
  const { score } = useMemo(() => compare(fingerprint(text), { earlier: pack(fingerprint(earlier)) }), [text, earlier])
  const parts = useMemo(() => mark(text, earlier), [text, earlier])
  return (
    <section className="part" id="check">
      <div className="wrap">
        <div className="intro"><h2>Try the similarity check</h2><p className="lead">This is the same check the portal runs on every file. Change either text and watch the number.</p></div>
        <div className="bench">
          <Field label="An earlier project" as="textarea" maxLength={5000} value={earlier} onChange={event => setEarlier(event.target.value)} />
          <Field label="A new project" as="textarea" maxLength={5000} value={text} onChange={event => setText(event.target.value)} />
          <div className="result"><b className="num">{score}%</b><div style={{ display: 'grid', gap: 8 }}><Track value={score} tone={score >= 40 ? 'red' : 'green'} /><p className="soft" role="status">{score >= 40 ? 'Above the usual limit of 40%, so an admin would look at it.' : score ? 'Some sentences are the same, but it stays below the usual limit of 40%.' : 'No run of five words is the same.'}</p></div></div>
          <div className="paper" style={{ gridColumn: '1 / -1', minHeight: 0 }} aria-label="The new project with the same parts marked" role="region">{parts.map((part, i) => (part.same ? <mark key={i}>{part.text}</mark> : part.text))}</div>
        </div>
      </div>
    </section>
  )
}

function Roles() {
  const { enterDemo } = useCampus()
  const [picked, setPicked] = useState('student')
  const tabs = useRef(null)
  const [id, label, title, points] = ROLES.find(([role]) => role === picked)
  const move = event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const next = (ROLES.findIndex(([role]) => role === picked) + step + ROLES.length) % ROLES.length
    setPicked(ROLES[next][0]); tabs.current.children[next].focus()
  }
  return (
    <section className="part" id="roles" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="intro"><h2>Three people, three portals</h2></div>
        <div className="tabs" role="tablist" aria-label="Roles" ref={tabs} onKeyDown={move}>
          {ROLES.map(([role, name]) => <button key={role} type="button" role="tab" id={`tab-${role}`} aria-controls="role-panel" aria-selected={role === picked} tabIndex={role === picked ? 0 : -1} onClick={() => setPicked(role)}>{name}</button>)}
        </div>
        <div className="role" role="tabpanel" id="role-panel" aria-labelledby={`tab-${id}`}>
          <div><h3 style={{ fontSize: '1.4rem' }}>{title}</h3><ul>{points.map(point => <li key={point}><Check size={22} weight="bold" aria-hidden="true" /><span>{point}</span></li>)}</ul><Button onClick={() => enterDemo(id)}>Open the demo as {label.toLowerCase()}</Button></div>
          <img className="shot" src={`/images/${id}.webp`} width="1200" height="800" alt={`The ${label.toLowerCase()} pages of the portal`} loading="lazy" />
        </div>
      </div>
    </section>
  )
}
