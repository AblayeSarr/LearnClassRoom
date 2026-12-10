import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, GraduationCap, Shield, Users } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { getInitials } from '../../utils/initials'
import { useToast } from '../../hooks/useToast'
import type { Course } from '../../entities/course'
import type { User } from '../../entities/user'
import { toErrorMessage } from '../../services/apiClient'
import { getManagedCourses } from '../../services/course.service'
import { getUsers } from '../../services/user.service'
import './AdminDashboard.css'

interface DashboardStats {
  totalUsers: number
  admins: number
  teachers: number
  learners: number
  totalCourses: number
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date)
}

function statusTone(status: Course['status']): 'success' | 'warning' | 'neutral' {
  if (status === 'published') return 'success'
  if (status === 'draft') return 'warning'
  return 'neutral'
}

function statusLabel(status: Course['status']): string {
  if (status === 'published') return 'Publié'
  if (status === 'draft') return 'Brouillon'
  return 'Archivé'
}

export function AdminDashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentUsers, setRecentUsers] = useState<User[]>([])
  const [recentCourses, setRecentCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const [allUsers, admins, teachers, learners, courses, usersList, coursesList] =
        await Promise.all([
          getUsers({ page: 1, perPage: 1 }, signal),
          getUsers({ page: 1, perPage: 1, role: 'admin' }, signal),
          getUsers({ page: 1, perPage: 1, role: 'teacher' }, signal),
          getUsers({ page: 1, perPage: 1, role: 'learner' }, signal),
          getManagedCourses({ page: 1, perPage: 1 }, signal),
          getUsers({ page: 1, perPage: 5 }, signal),
          getManagedCourses({ page: 1, perPage: 5 }, signal),
        ])

      if (signal?.aborted) return

      setStats({
        totalUsers: allUsers.pagination.total,
        admins: admins.pagination.total,
        teachers: teachers.pagination.total,
        learners: learners.pagination.total,
        totalCourses: courses.pagination.total,
      })
      setRecentUsers(usersList.users)
      setRecentCourses(coursesList.courses)
    } catch (err) {
      if (signal?.aborted) return
      const message = toErrorMessage(err)
      setError(message)
      toast.error(message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  return (
    <div className="admin-dashboard">
      <PageHeader
        eyebrow="Administration"
        title="Tableau de bord"
        description="Vue d'ensemble de la plateforme, des utilisateurs et des formations."
        actions={
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            Actualiser
          </Button>
        }
      />

      {user?.email_verified === false && (
        <Alert tone="warning" title="Vérification email requise">
          Votre email administrateur n'est pas vérifié. L'accès à la gestion des utilisateurs peut être refusé par le serveur.
        </Alert>
      )}

      {error && (
        <Card className="admin-dashboard__error">
          <Alert tone="error">{error}</Alert>
          <Button variant="outline" onClick={() => void load()}>
            Réessayer
          </Button>
        </Card>
      )}

      <section className="admin-dashboard__stats" aria-label="Statistiques">
        <StatCard
          label="Utilisateurs"
          value={stats?.totalUsers ?? 0}
          icon={<Users size={22} />}
          tone="primary"
          loading={loading}
        />
        <StatCard
          label="Administrateurs"
          value={stats?.admins ?? 0}
          icon={<Shield size={22} />}
          tone="danger"
          loading={loading}
        />
        <StatCard
          label="Enseignants"
          value={stats?.teachers ?? 0}
          icon={<GraduationCap size={22} />}
          tone="info"
          loading={loading}
        />
        <StatCard
          label="Apprenants"
          value={stats?.learners ?? 0}
          icon={<Users size={22} />}
          tone="success"
          loading={loading}
        />
        <StatCard
          label="Formations"
          value={stats?.totalCourses ?? 0}
          icon={<BookOpen size={22} />}
          tone="warning"
          loading={loading}
        />
      </section>

      <div className="admin-dashboard__panels">
        <Card className="admin-dashboard__panel">
          <div className="admin-dashboard__panel-head">
            <div>
              <h2 className="admin-dashboard__panel-title">Utilisateurs récents</h2>
              <p className="admin-dashboard__panel-sub">Derniers comptes créés</p>
            </div>
            <Link to="/admin/users" className="btn btn--ghost btn--sm">
              Voir tout
            </Link>
          </div>
          {loading ? (
            <div className="admin-dashboard__skeletons">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} height={52} />
              ))}
            </div>
          ) : recentUsers.length === 0 ? (
            <EmptyState title="Aucun utilisateur" description="Aucun utilisateur à afficher pour le moment." />
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Rôle</th>
                    <th>Créé le</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="admin-dashboard__user-cell">
                          <span className="avatar admin-dashboard__avatar">
                            {getInitials(item.name)}
                          </span>
                          <div>
                            <div className="admin-dashboard__primary">{item.name}</div>
                            <div className="admin-dashboard__secondary">{item.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={item.role === 'admin' ? 'danger' : item.role === 'teacher' ? 'info' : 'neutral'}>
                          {item.role}
                        </Badge>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="admin-dashboard__panel">
          <div className="admin-dashboard__panel-head">
            <div>
              <h2 className="admin-dashboard__panel-title">Formations récentes</h2>
              <p className="admin-dashboard__panel-sub">Dernières formations gérées</p>
            </div>
            <Link to="/admin/courses" className="btn btn--ghost btn--sm">
              Voir tout
            </Link>
          </div>
          {loading ? (
            <div className="admin-dashboard__skeletons">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} height={52} />
              ))}
            </div>
          ) : recentCourses.length === 0 ? (
            <EmptyState title="Aucune formation" description="Aucune formation à afficher pour le moment." />
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Formation</th>
                    <th>Statut</th>
                    <th>Créée le</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCourses.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <div className="admin-dashboard__primary">{course.title}</div>
                        <div className="admin-dashboard__secondary">{course.creator?.name ?? '—'}</div>
                      </td>
                      <td>
                        <Badge tone={statusTone(course.status)}>{statusLabel(course.status)}</Badge>
                      </td>
                      <td>{formatDate(course.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
