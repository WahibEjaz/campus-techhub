import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useCampus } from './data/campus'
import Home from './pages/public/Home'
import { Closed, FinishProfile, Forgot, Login, Signup, Waiting } from './pages/public/Gate'

const page = (load, name) => lazy(() => load().then(found => ({ default: found[name] })))
const student = () => import('./pages/student/Student')
const teacher = () => import('./pages/teacher/Teacher')
const admin = () => import('./pages/admin/Admin')
const shared = () => import('./pages/shared/Shared')
const project = () => import('./pages/shared/Project')

const PAGES = {
  student: [['', page(student, 'Dashboard')], ['projects', page(student, 'Projects')], ['courses', page(student, 'Courses')], ['submit', page(student, 'Submit')], ['submit/:id', page(student, 'Submit')]],
  teacher: [['', page(teacher, 'Dashboard')], ['reviews', page(teacher, 'Reviews')], ['courses', page(teacher, 'Courses')], ['courses/:id', page(teacher, 'Course')]],
  admin: [['', page(admin, 'Dashboard')], ['users', page(admin, 'Users')], ['courses', page(admin, 'Courses')], ['submissions', page(admin, 'Submissions')], ['integrity', page(admin, 'Integrity')], ['reports', page(admin, 'Reports')], ['settings', page(admin, 'Settings')]],
}
const SHARED = [['explore', page(shared, 'Explore')], ['help', page(shared, 'Help')], ['help/:id', page(shared, 'Question')], ['people', page(shared, 'People')], ['people/:id', page(shared, 'Person')], ['account', page(shared, 'Account')], ['project/:id', page(project, 'Project')]]

const Loading = () => <div className="gate" role="status"><p className="soft">Loading…</p></div>

export default function App() {
  const { state, me } = useCampus()
  const { pathname, state: came } = useLocation()

  if (state === 'loading') return <Loading />
  if (state === 'unfinished') return <FinishProfile />
  if (state === 'pending') return <Waiting />
  if (state === 'blocked' || state === 'refused') return <Closed />
  if (state === 'out') {
    return (
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: pathname }} />} />
      </Routes>
    )
  }

  const start = `/${me.role}`
  const from = came?.from && (!/^\/(student|teacher|admin)/.test(came.from) || came.from.startsWith(start)) ? came.from : start
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          {PAGES[me.role].map(([path, Page]) => <Route key={path} path={`${start}/${path}`} element={<Page />} />)}
          {SHARED.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
        </Route>
        <Route path="*" element={<Navigate to={['/', '/login', '/signup', '/forgot'].includes(pathname) ? from : start} replace />} />
      </Routes>
    </Suspense>
  )
}
