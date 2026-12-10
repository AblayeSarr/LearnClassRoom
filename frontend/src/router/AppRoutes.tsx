import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from '../components/ui'
import { AuthLayout } from '../layouts/AuthLayout'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { RequireAuth, GuestOnly, RequireRole } from './guards'
import { getRoleHomePath } from './role'
import { useAuth } from '../contexts/useAuth'

import { Home } from '../pages/public/Home'
import { About } from '../pages/public/About'
import { CoursesCatalog } from '../pages/public/CoursesCatalog'
import { CourseDetails } from '../pages/public/CourseDetails'
import { LearningPaths } from '../pages/public/LearningPaths'
import { LearningPathDetails } from '../pages/public/LearningPathDetails'
import { NotFound } from '../pages/NotFound'
import { PublicLive } from '../pages/live/PublicLive'

const LiveRoom = lazy(() =>
  import('../pages/live/LiveRoom').then((module) => ({
    default: module.LiveRoom,
  })),
)

import { Login } from '../pages/auth/Login'
import { Register } from '../pages/auth/Register'
import { ForgotPassword } from '../pages/auth/ForgotPassword'
import { ResetPassword } from '../pages/auth/ResetPassword'
import { VerifyEmail } from '../pages/auth/VerifyEmail'
import { Profile } from '../pages/auth/Profile'
import { Sessions } from '../pages/auth/Sessions'
import { Settings } from '../pages/auth/Settings'

import { LearnerDashboard } from '../pages/learner/LearnerDashboard'
import { MyCourses } from '../pages/learner/MyCourses'
import { LearnerLives } from '../pages/learner/LearnerLives'
import { LearnerEndedLives } from '../pages/learner/LearnerEndedLives'
import { QuizResults } from '../pages/learner/QuizResults'
import { TeacherDashboard } from '../pages/teacher/TeacherDashboard'
import { CourseManage } from '../pages/teacher/CourseManage'
import { CourseEditor } from '../pages/teacher/CourseEditor'
import { TeacherLives } from '../pages/teacher/TeacherLives'
import { TeacherEndedLives } from '../pages/teacher/TeacherEndedLives'
import { QuestionBank } from '../pages/teacher/QuestionBank'
import { AdminDashboard } from '../pages/admin/AdminDashboard'
import { AdminEndedLives } from '../pages/admin/AdminEndedLives'
import { UsersPage } from '../pages/admin/UsersPage'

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
    <>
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
    </>
  )
}
