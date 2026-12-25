// The data every page uses, and every action that changes it.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as login from './firebase'
import { DEMO } from '../config'
import { demoTree, onlineTree } from './tree'
import { DEMO_USERS } from './seed'
import { compare, fingerprint, pack } from '../lib/similarity'
import { list, newest } from '../lib/format'

const Campus = createContext(null)
export const useCampus = () => useContext(Campus)

const remember = role => { try { role ? sessionStorage.setItem('campus-demo', role) : sessionStorage.removeItem('campus-demo') } catch { /* private window */ } }
const remembered = () => { if (!DEMO) return null; try { return sessionStorage.getItem('campus-demo') } catch { return null } }

// Keeps a part of the tree up to date. undefined means it is still loading.
function useLive(tree, path) {
  const [state, setState] = useState({})
  useEffect(() => {
    if (!tree || !path) return undefined
    return tree.watch(path, value => setState({ tree, path, value }), () => setState({ tree, path, value: null, refused: true }))
  }, [tree, path])
  return state.tree === tree && state.path === path ? state : {}
}

// The same for a list of ids, each in its own place
function useLiveEach(tree, folder, ids) {
  const [found, setFound] = useState({})
  const key = ids.join(' ')
  useEffect(() => {
    setFound({})
    if (!tree || !key) return undefined
    const stops = key.split(' ').map(id => tree.watch(`${folder}/${id}`, value => setFound(all => ({ ...all, [id]: value })), () => {}))
    return () => stops.forEach(stop => stop())
  }, [tree, folder, key])
  return found
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const clean = map => Object.fromEntries(Object.entries(map ?? {}).filter(([, value]) => value))

export function CampusProvider({ children }) {
  const [demo, setDemo] = useState(remembered)
  const [account, setAccount] = useState(undefined) // undefined: still finding out, null: nobody
  useEffect(() => login.watchLogin(setAccount), [])

  const tree = demo ? demoTree : account ? onlineTree : null
  const id = demo ? DEMO_USERS[demo] : account?.uid
  const school = useLive(id ? null : onlineTree, 'settings/school').value // for the first page
  const mine = useLive(tree, id && `users/${id}`)
  const active = mine.value?.status === 'active'
  const open = active ? tree : null
  const staff = active && mine.value.role !== 'student'

  const users = useLive(open, 'users').value
  const courses = useLive(open, 'courses').value
  const projects = useLive(open, 'projects').value
  const help = useLive(open, 'help').value
  const settings = useLive(open, 'settings').value
  const notices = useLive(open, id && `notices/${id}`).value
  const contacts = useLive(active && mine.value.role === 'admin' ? tree : null, 'contacts').value

  // Staff read every review. A student only reads the reviews of their own projects.
  const own = useMemo(() => list(projects).filter(project => project.owner === id).map(project => project.id).sort(), [projects, id])
  const each = staff ? [] : own
  const allReviews = useLive(staff ? tree : null, 'reviews').value
  const allChecks = useLive(staff ? tree : null, 'checks').value
  const allFlags = useLive(staff ? tree : null, 'flags').value
  const ownReviews = useLiveEach(open, 'reviews', each)
  const ownChecks = useLiveEach(open, 'checks', each)

  const reviews = staff ? allReviews : ownReviews
  const checks = staff ? allChecks : ownChecks
  const flags = allFlags
  const threshold = settings?.threshold ?? 40

  const ready = demo || account !== undefined
  const state = !ready ? 'loading' : !tree ? 'out' : mine.value === undefined ? 'loading' : !mine.value ? (mine.refused ? 'refused' : 'unfinished')
    : !active ? mine.value.status : [users, courses, projects].includes(undefined) ? 'loading' : 'in'

  const me = useMemo(() => (mine.value ? { id, ...mine.value } : null), [mine.value, id])

  const flagOf = useCallback(project => {
    const check = checks?.[project.id]
    if (!check || check.score < threshold) return null
    const flag = flags?.[project.id]
    return flag?.version === project.version ? flag.state : 'open'
  }, [checks, flags, threshold])

  const value = useMemo(() => {
    const update = changes => tree.update(changes)
    const notify = (to, text, link) => (!to || to === id ? {} : { [`notices/${to}/${newId()}`]: { text: text.slice(0, 200), link, by: id, at: Date.now() } })
    const admins = () => list(users).filter(user => user.role === 'admin' && user.status === 'active')
    const nameOf = who => users?.[who]?.name ?? 'Someone who left'

    // Compares a text with every project that was sent in before it
    async function check(projectId, text, submitted) {
      const others = clean(await tree.get('prints'))
      for (const other of Object.keys(others)) if (other === projectId || !projects[other] || projects[other].submitted > submitted) delete others[other]
      const prints = fingerprint(text)
      return { prints, result: compare(prints, others) }
    }

    return {
      state, demo, school, tree, account, me, users, contacts, courses, projects, help, settings, threshold, reviews, checks, flagOf, nameOf,
      email: demo ? 'demo@example.edu' : account?.email,
      notices: list(notices).sort(newest('at')),

      read: path => tree.get(path),

      /* ---- Account ---- */
      enterDemo(role) { remember(role); setDemo(role) },
      resetDemo: () => demoTree.reset(),
      async leave() { if (demo) { remember(null); setDemo(null) } else await login.logOut() },
      logIn: login.logIn,
      sendReset: login.sendReset,
      changePassword: login.changePassword,
      createLogin: login.createLogin,
      // The email ending the admins chose. With an ending, people also have to prove that the email is theirs.
      emailEnding: () => onlineTree.get('settings/domain'),
      sendProof: login.sendProof,
      isProven: login.isProven,
      // A teacher waits until an admin says yes
      createProfile(user, { name, role, reg, semester, department }) {
        return onlineTree.update({
          [`users/${user.uid}`]: { name, role, department, status: role === 'teacher' ? 'pending' : 'active', joined: Date.now(), ...(role === 'student' && { reg, semester: Number(semester) }) },
          [`contacts/${user.uid}`]: { email: user.email },
        })
      },
      saveProfile: changes => update(Object.fromEntries(Object.entries(changes).map(([key, content]) => [`users/${id}/${key}`, content === '' ? null : content]))),
      readNotices: () => update(Object.fromEntries(list(notices).map(notice => [`notices/${id}/${notice.id}`, null]))),

      /* ---- Projects ---- */
      async sendProject({ project, title, summary, tags, course, file }) {
        const projectId = project?.id ?? newId()
        const submitted = Date.now()
        const version = file && project?.file ? project.version + 1 : project?.version ?? 1
        const changes = {
          [`projects/${projectId}`]: {
            title, summary, course, submitted, version, created: project?.created ?? submitted, owner: id, semester: me.semester, status: file ? 'submitted' : 'topic',
            ...(tags.length && { tags }), ...(file && { file: { name: file.name, size: file.size } }),
          },
          ...notify(courses[course].teacher, `${me.name} ${file ? 'sent in' : 'suggested the topic'} "${title}".`, `/project/${projectId}`),
        }
        let result
        if (file) {
          const checked = await check(projectId, file.text, submitted)
          result = checked.result
          Object.assign(changes, {
            [`files/${projectId}`]: { data: file.data },
            [`texts/${projectId}`]: file.text || null,
            [`prints/${projectId}`]: pack(checked.prints) || null,
            [`checks/${projectId}`]: { ...result, at: submitted, by: id, version },
          })
          if (result.score >= threshold) for (const admin of admins()) Object.assign(changes, notify(admin.id, `"${title}" is ${result.score}% like earlier projects.`, '/admin/integrity'))
        }
        await update(changes)
        return { projectId, result }
      },
      removeProject: project => update(Object.fromEntries(['projects', 'files', 'texts', 'prints', 'checks', 'reviews', 'flags'].map(folder => [`${folder}/${project.id}`, null]))),

      // Staff check again when they open a project, so the number does not depend on the student's browser
      async checkAgain(project) {
        const text = await tree.get(`texts/${project.id}`)
        if (!text) return
        const { result: { score, matches } } = await check(project.id, text, project.submitted)
        const now = checks?.[project.id]
        const same = now && now.version === project.version && now.score === score && JSON.stringify(clean(now.matches)) === JSON.stringify(matches)
        if (!same) await update({ [`checks/${project.id}`]: { score, matches, at: Date.now(), by: id, version: project.version } })
      },
      review: (project, { status, grade, feedback }) => update({
        [`projects/${project.id}/status`]: status,
        [`reviews/${project.id}`]: { feedback, by: id, at: Date.now(), ...(grade && { grade }) },
        ...notify(project.owner, `${me.name} ${{ approved: 'approved', rejected: 'rejected', changes: 'asked for changes in', 'topic-approved': 'approved the topic' }[status]} "${project.title}".`, `/project/${project.id}`),
      }),
      settle: (project, state, note) => update({
        [`flags/${project.id}`]: { state, note, by: id, at: Date.now(), version: project.version },
        ...(state === 'confirmed' && notify(courses[project.course]?.teacher, `"${project.title}" was confirmed as copied.`, `/project/${project.id}`)),
      }),

      /* ---- Help ---- */
      ask({ title, body, topic }) {
        const question = newId()
        return update({ [`help/${question}`]: { title, body, topic, by: id, at: Date.now(), status: 'open' } }).then(() => question)
      },
      answer: (question, text) => update({
        [`answers/${question.id}/${newId()}`]: { by: id, text, at: Date.now() },
        ...notify(question.by, `${me.name} answered "${question.title}".`, `/help/${question.id}`),
      }),
      solve: (question, answer) => update({
        [`help/${question.id}/status`]: answer ? 'solved' : 'open', [`help/${question.id}/best`]: answer?.id ?? null,
        ...(answer && notify(answer.by, `${me.name} marked your answer as the one that helped.`, `/help/${question.id}`)),
      }),
      removeQuestion: question => update({ [`help/${question.id}`]: null, [`answers/${question.id}`]: null }),

      /* ---- Courses, people and settings ---- */
      saveCourse: ({ id: courseId = newId(), ...course }) => update({ [`courses/${courseId}`]: course }),
      saveCourseDetails: (courseId, { deadline, brief }) => update({ [`courses/${courseId}/deadline`]: deadline, [`courses/${courseId}/brief`]: brief || null }),
      removeCourse: courseId => update({ [`courses/${courseId}`]: null }),
      setPerson: (person, changes) => update({
        ...Object.fromEntries(Object.entries(changes).map(([key, content]) => [`users/${person.id}/${key}`, content])),
        ...(changes.status === 'active' && person.status === 'pending' && notify(person.id, 'Your teacher account is open. Welcome to Campus TechHub.', '/')),
      }),
      saveSettings: changes => update(Object.fromEntries(Object.entries(changes).map(([key, content]) => [`settings/${key}`, content === '' ? null : content]))),
    }
  }, [tree, id, demo, school, account, me, state, users, contacts, courses, projects, help, settings, threshold, reviews, checks, notices, flagOf])

  return <Campus.Provider value={value}>{children}</Campus.Provider>
}

export { useLive }
