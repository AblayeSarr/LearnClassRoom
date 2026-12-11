import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from '../components/ui'
import { AuthLayout } from '../layouts/AuthLayout'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { RequireAuth, GuestOnly, RequireRole } from './guards'
import { getRoleHomePath } from './role'
import { useAuth } from '../contexts/useAuth'

const Home = lazy(() =>
  import('../pages/public/Home').then((module) => ({ default: module.Home })),
)
const About = lazy(() =>
  import('../pages/public/About').then((module) => ({ default: module.About })),
)
const CoursesCatalog = lazy(() =>
  import('../pages/public/CoursesCatalog').then((module) => ({
    default: module.CoursesCatalog,
  })),
)
const CourseDetails = lazy(() =>
  import('../pages/public/CourseDetails').then((module) => ({
    default: module.CourseDetails,
  })),
)
const LearningPaths = lazy(() =>
  import('../pages/public/LearningPaths').then((module) => ({
    default: module.LearningPaths,
  })),
)
const LearningPathDetails = lazy(() =>
  import('../pages/public/LearningPathDetails').then((module) => ({
    default: module.LearningPathDetails,
  })),
)
const NotFound = lazy(() =>
  import('../pages/NotFound').then((module) => ({ default: module.NotFound })),
)
const PublicLive = lazy(() =>
  import('../pages/live/PublicLive').then((module) => ({
    default: module.PublicLive,
  })),
)

const LiveRoom = lazy(() =>
  import('../pages/live/LiveRoom').then((module) => ({
    default: module.LiveRoom,
  })),
)

const Login = lazy(() =>
  import('../pages/auth/Login').then((module) => ({ default: module.Login })),
)
const Register = lazy(() =>
  import('../pages/auth/Register').then((module) => ({
    default: module.Register,
  })),
)
const ForgotPassword = lazy(() =>
  import('../pages/auth/ForgotPassword').then((module) => ({
    default: module.ForgotPassword,
  })),
)
const ResetPassword = lazy(() =>
  import('../pages/auth/ResetPassword').then((module) => ({
    default: module.ResetPassword,
  })),
)
const VerifyEmail = lazy(() =>
  import('../pages/auth/VerifyEmail').then((module) => ({
    default: module.VerifyEmail,
  })),
)
const Profile = lazy(() =>
  import('../pages/auth/Profile').then((module) => ({
    default: module.Profile,
  })),
)
const Sessions = lazy(() =>
  import('../pages/auth/Sessions').then((module) => ({
    default: module.Sessions,
  })),
)
const Settings = lazy(() =>
  import('../pages/auth/Settings').then((module) => ({
    default: module.Settings,
  })),
)

const LearnerDashboard = lazy(() =>
  import('../pages/learner/LearnerDashboard').then((module) => ({
    default: module.LearnerDashboard,
  })),
)
const MyCourses = lazy(() =>
  import('../pages/learner/MyCourses').then((module) => ({
    default: module.MyCourses,
  })),
)
const LearnerLives = lazy(() =>
  import('../pages/learner/LearnerLives').then((module) => ({
    default: module.LearnerLives,
  })),
)
const LearnerEndedLives = lazy(() =>
  import('../pages/learner/LearnerEndedLives').then((module) => ({
    default: module.LearnerEndedLives,
  })),
)
const QuizResults = lazy(() =>
  import('../pages/learner/QuizResults').then((module) => ({
    default: module.QuizResults,
  })),
)
const TeacherDashboard = lazy(() =>
  import('../pages/teacher/TeacherDashboard').then((module) => ({
    default: module.TeacherDashboard,
  })),
)
const CourseManage = lazy(() =>
  import('../pages/teacher/CourseManage').then((module) => ({
    default: module.CourseManage,
  })),
)
const CourseEditor = lazy(() =>
  import('../pages/teacher/CourseEditor').then((module) => ({
    default: module.CourseEditor,
  })),
)
const TeacherLives = lazy(() =>
  import('../pages/teacher/TeacherLives').then((module) => ({
    default: module.TeacherLives,
  })),
)
const TeacherEndedLives = lazy(() =>
  import('../pages/teacher/TeacherEndedLives').then((module) => ({
    default: module.TeacherEndedLives,
  })),
)
const QuestionBank = lazy(() =>
  import('../pages/teacher/QuestionBank').then((module) => ({
    default: module.QuestionBank,
  })),
)
const AdminDashboard = lazy(() =>
  import('../pages/admin/AdminDashboard').then((module) => ({
    default: module.AdminDashboard,
  })),
)
const AdminEndedLives = lazy(() =>
  import('../pages/admin/AdminEndedLives').then((module) => ({
    default: module.AdminEndedLives,
  })),
)
const UsersPage = lazy(() =>
  import('../pages/admin/UsersPage').then((module) => ({
    default: module.UsersPage,
  })),
)

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function RoleRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? getRoleHomePath(user.role) : '/login'} replace />
}

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="app-loader">
          <Spinner size={36} />
          <span>Chargement…</span>
        </div>
      }
    >
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/paths" element={<LearningPaths />} />
          <Route path="/paths/:slug" element={<LearningPathDetails />} />
          <Route path="/courses" element={<CoursesCatalog />} />
          <Route path="/courses/:id" element={<CourseDetails />} />
          <Route path="/live/:slug" element={<PublicLive />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route
          path="/live/:slug/room"
          element={
            <Suspense
              fallback={
                <div className="app-loader">
                  <Spinner size={36} />
                  <span>Chargement de la salle…</span>
                </div>
              }
            >
              <LiveRoom />
            </Suspense>
          }
        />

        <Route element={<AuthLayout />}>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/dashboard" element={<RoleRedirect />} />

          <Route element={<RequireRole roles={['admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<UsersPage />} />
              <Route path="/admin/courses" element={<CourseManage />} />
              <Route path="/admin/questions" element={<QuestionBank />} />
              <Route path="/admin/lives/ended" element={<AdminEndedLives />} />
              <Route path="/admin/courses/:id/edit" element={<CourseEditor />} />
            </Route>
          </Route>

          <Route element={<RequireRole roles={['teacher']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/teacher" element={<TeacherDashboard />} />
              <Route path="/teacher/courses" element={<CourseManage />} />
              <Route path="/teacher/questions" element={<QuestionBank />} />
              <Route path="/teacher/lives" element={<TeacherLives />} />
              <Route path="/teacher/lives/ended" element={<TeacherEndedLives />} />
              <Route path="/teacher/courses/:id/edit" element={<CourseEditor />} />
            </Route>
          </Route>

          <Route element={<RequireRole roles={['learner']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/learner" element={<LearnerDashboard />} />
              <Route path="/my-courses" element={<MyCourses />} />
              <Route path="/learner/quizzes" element={<QuizResults />} />
              <Route path="/learner/lives" element={<LearnerLives />} />
              <Route path="/learner/lives/ended" element={<LearnerEndedLives />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
