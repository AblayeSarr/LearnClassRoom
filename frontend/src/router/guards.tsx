import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '../components/ui'
import { useAuth } from '../contexts/useAuth'
import type { UserRole } from '../entities/user'
import { getRoleHomePath } from './role'

function Loading() {
  return (
    <div className="app-loader">
      <Spinner size={36} />
      <span>Chargement de votre espace…</span>
    </div>
  )
}

export function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <Loading />

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

export function GuestOnly() {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) return <Loading />

  if (isAuthenticated) {
    return <Navigate to={getRoleHomePath(user?.role ?? 'learner')} replace />
  }

  return <Outlet />
}

export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { user } = useAuth()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user?.role ?? 'learner')} replace />
  }

  return <Outlet />
}
