import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowCounterClockwise, Bell, BookOpen, ChartBar, ClipboardText, FolderOpen, Gear, House, Lifebuoy, List, MagnifyingGlass, Moon, ShieldCheck,
  SignOut, Sun, UsersThree,
} from '@phosphor-icons/react'
import { useCampus } from '../data/campus'
import { ago, list } from '../lib/format'
import { Avatar, Badge, Brand, Button, Empty, Modal, useAction } from './ui'

const SHARED = [['/explore', 'Explore projects', MagnifyingGlass], ['/help', 'Help forum', Lifebuoy], ['/people', 'People', UsersThree]]
const MENU = {
  student: [['/student', 'Dashboard', House], ['/student/projects', 'My projects', FolderOpen], ['/student/courses', 'My courses', BookOpen], ...SHARED],
  teacher: [['/teacher', 'Dashboard', House], ['/teacher/reviews', 'Reviews', ClipboardText], ['/teacher/courses', 'Courses', BookOpen], ...SHARED],
  admin: [['/admin', 'Dashboard', House], ['/admin/users', 'Users', UsersThree], ['/admin/courses', 'Courses', BookOpen], ['/admin/submissions', 'Submissions', FolderOpen], ['/admin/integrity', 'Integrity', ShieldCheck], ['/admin/reports', 'Reports', ChartBar], ['/admin/settings', 'Settings', Gear], ...SHARED.slice(0, 2)],
}
export const ROLE = { student: 'Student', teacher: 'Teacher', admin: 'Admin' }

export function Theme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const change = () => { document.documentElement.dataset.theme = next; setTheme(next); try { localStorage.setItem('campus-theme', next) } catch { /* private window */ } }
  return <button type="button" className="icon-btn" onClick={change} aria-label={`Use the ${next} theme`}>{theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}</button>
}

// How many things wait for this person, shown in the menu
export function useWaiting() {
  const { me, projects, courses, users, flagOf } = useCampus()
  if (me.role === 'student') return {}
  const waiting = list(projects).filter(project => ['submitted', 'topic'].includes(project.status))
  if (me.role === 'teacher') return { '/teacher/reviews': waiting.filter(project => courses?.[project.course]?.teacher === me.id).length }
  return { '/admin/users': list(users).filter(user => user.status === 'pending').length, '/admin/integrity': list(projects).filter(project => flagOf(project) === 'open').length }
}

function Notices({ onClose }) {
  const { notices, readNotices } = useCampus()
  const [run, busy] = useAction()
  return (
    <Modal title="Notifications" onClose={onClose}>
      {notices.length ? (
        <>
          <ul className="lines">
            {notices.map(notice => <li key={notice.id}><Link className="title" to={notice.link} onClick={onClose}>{notice.text}</Link><span className="meta">{ago(notice.at)}</span></li>)}
          </ul>
          <Button look="plain" wide style={{ marginTop: 18 }} disabled={busy} onClick={() => run(readNotices)}>Clear all</Button>
        </>
      ) : <Empty icon={Bell} title="Nothing new">You see it here when someone reviews, answers or needs you.</Empty>}
    </Modal>
  )
}

export function Layout() {
  const { me, demo, notices, leave, resetDemo } = useCampus()
  const [menu, setMenu] = useState(false)
  const [bell, setBell] = useState(false)
  const { pathname } = useLocation()
  const waiting = useWaiting()
  const [run] = useAction()

  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const close = event => { if (event.key === 'Escape') setMenu(false) }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [])

  return (
    <div className="app">
      <a className="skip" href="#main">Skip to the page</a>
      <aside className={`side ${menu ? 'open' : ''}`} id="menu">
        <Brand to={`/${me.role}`} />
        <nav aria-label="Main">
          {MENU[me.role].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === `/${me.role}`}><Icon size={21} weight="duotone" aria-hidden="true" />{label}{waiting[to] > 0 && <Badge tone="blue">{waiting[to]}<span className="hide"> waiting</span></Badge>}</NavLink>
          ))}
        </nav>
        <div className="foot">
          {demo && <button type="button" onClick={() => run(resetDemo, 'The sample data is back as it was.')}><ArrowCounterClockwise size={21} aria-hidden="true" />Reset the demo</button>}
          <button type="button" onClick={leave}><SignOut size={21} aria-hidden="true" />{demo ? 'Leave the demo' : 'Log out'}</button>
        </div>
      </aside>
      <div>
        <header className="top">
          <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(open => !open)}><List size={24} /></button>
          <div className="grow">{demo && <DemoSwitch />}</div>
          <Theme />
          <button type="button" className="icon-btn" onClick={() => setBell(true)} aria-label={`Notifications, ${notices.length} new`}><Bell size={22} />{notices.length > 0 && <span className="count" aria-hidden="true">{notices.length}</span>}</button>
          <Link className="who" to="/account"><Avatar name={me.name} /><div><b>{me.name}</b><span className="soft small">{ROLE[me.role]}</span></div></Link>
        </header>
        <main className="page" id="main" tabIndex={-1} onPointerDown={() => menu && setMenu(false)}><Outlet /></main>
      </div>
      {bell && <Notices onClose={() => setBell(false)} />}
    </div>
  )
}

function DemoSwitch() {
  const { demo, enterDemo } = useCampus()
  return (
    <label className="row small" style={{ flexWrap: 'nowrap' }}>
      <span className="soft demo-word">Demo account</span>
      <select aria-label="Demo account" value={demo} onChange={event => enterDemo(event.target.value)} style={{ minHeight: 40, padding: '6px 10px', borderRadius: 10, border: '1px solid var(--field)', background: 'var(--card)', fontWeight: 600 }}>
        {Object.entries(ROLE).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  )
}
