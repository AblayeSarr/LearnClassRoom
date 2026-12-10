import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Archive,
  BookOpen,
  CheckCircle2,
  FileText,
  LayoutDashboard,
  RotateCcw,
} from 'lucide-react'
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
import type { Course, CourseStatus } from '../../entities/course'
import { toErrorMessage } from '../../services/apiClient'
import { getManagedCourses } from '../../services/course.service'
import './TeacherDashboard.css'

function statusMeta(status: CourseStatus): {
  label: string
  tone: 'success' | 'warning' | 'danger'
} {
  if (status === 'published') return { label: 'Publiée', tone: 'success' }
  if (status === 'draft') return { label: 'Brouillon', tone: 'warning' }
  return { label: 'Archivée', tone: 'danger' }
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date)
}

export function TeacherDashboard() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  function reload() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    getManagedCourses({ page: 1, perPage: 100 }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCourses(data?.courses ?? [])
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((course) => course?.status === 'published').length,
      draft: courses.filter((course) => course?.status === 'draft').length,
      archived: courses.filter((course) => course?.status === 'archived').length,
    }),
    [courses],
  )

  const recent = useMemo(
    () =>
      [...courses]
        .sort((a, b) =>
          String(b?.updated_at ?? b?.created_at ?? '').localeCompare(
            String(a?.updated_at ?? a?.created_at ?? ''),
          ),
        )
        .slice(0, 5),
    [courses],
  )

  return (
    <div className="teacher-dashboard">
      <PageHeader
        eyebrow="Espace enseignant"
        title="Tableau de bord"
        description="Pilotez vos formations, suivez leur statut et accédez rapidement à leur édition."
        actions={
          <Link to="/teacher/courses" className="btn btn--primary">
            <LayoutDashboard size={16} /> Gérer mes formations
          </Link>
        }
      />

      {loading ? (
        <>
          <div className="teacher-dashboard__stats">
            <StatCard label="Formations" value="—" icon={<BookOpen size={22} />} loading />
            <StatCard
              label="Publiées"
              value="—"
              icon={<CheckCircle2 size={22} />}
              tone="success"
              loading
            />
            <StatCard
              label="Brouillons"
              value="—"
              icon={<FileText size={22} />}
              tone="warning"
              loading
            />
            <StatCard
              label="Archivées"
              value="—"
              icon={<Archive size={22} />}
              tone="danger"
              loading
            />
          </div>
          <Card className="teacher-dashboard__panel">
            <div className="teacher-dashboard__panel-head">
              <Skeleton width={180} height={22} />
            </div>
            <div className="teacher-dashboard__skeleton-list">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="teacher-dashboard__skeleton-row">
                  <Skeleton width="45%" height={16} />
                  <Skeleton width={80} height={22} />
                  <Skeleton width={110} height={14} />
                  <Skeleton width={70} height={30} />
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : error ? (
        <Card className="teacher-dashboard__state">
          <Alert tone="error" title="Impossible de charger vos formations">
            {error}
          </Alert>
          <Button variant="outline" icon={<RotateCcw size={16} />} onClick={reload}>
            Réessayer
          </Button>
        </Card>
      ) : (
        <>
          <div className="teacher-dashboard__stats">
            <StatCard
              label="Formations"
              value={stats.total}
              icon={<BookOpen size={22} />}
              hint="Toutes vos formations"
            />
            <StatCard
              label="Publiées"
              value={stats.published}
              icon={<CheckCircle2 size={22} />}
              tone="success"
              hint="Visibles par les apprenants"
            />
            <StatCard
              label="Brouillons"
              value={stats.draft}
              icon={<FileText size={22} />}
              tone="warning"
              hint="En cours de rédaction"
            />
            <StatCard
              label="Archivées"
              value={stats.archived}
              icon={<Archive size={22} />}
              tone="danger"
              hint="Hors catalogue"
            />
          </div>

          <Card className="teacher-dashboard__panel">
            <div className="teacher-dashboard__panel-head">
              <div>
                <span className="teacher-dashboard__eyebrow">Activité récente</span>
                <h2>Dernières formations</h2>
              </div>
              <Link to="/teacher/courses" className="teacher-dashboard__link">
                Tout voir <ArrowRight size={15} />
              </Link>
            </div>

            {recent.length === 0 ? (
              <EmptyState
                icon={<BookOpen size={30} />}
                title="Aucune formation"
                description="Créez votre première formation pour commencer à partager votre savoir."
                action={
                  <Link to="/teacher/courses" className="btn btn--primary">
                    Créer une formation <ArrowRight size={16} />
                  </Link>
                }
              />
            ) : (
              <div className="table-wrapper teacher-dashboard__table-wrapper">
                <table className="table teacher-dashboard__table">
                  <thead>
                    <tr>
                      <th>Formation</th>
                      <th>Niveau</th>
                      <th>Statut</th>
                      <th>Modifiée le</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((course) => {
                      const meta = statusMeta(course?.status ?? 'draft')

                      return (
                        <tr key={course?.id}>
                          <td>
                            <div className="teacher-dashboard__course">
                              <span className="teacher-dashboard__course-icon" aria-hidden="true">
                                <BookOpen size={17} />
                              </span>
                              <span>
                                <strong>{course?.title ?? 'Sans titre'}</strong>
                                <small>
                                  {course?.description?.trim()
                                    ? course.description
                                    : 'Aucune description'}
                                </small>
                              </span>
                            </div>
                          </td>
                          <td className="teacher-dashboard__level">{course?.level ?? '—'}</td>
                          <td>
                            <Badge tone={meta.tone} dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="teacher-dashboard__date">
                            {formatDate(course?.updated_at ?? course?.created_at)}
                          </td>
                          <td className="teacher-dashboard__action">
                            <Link
                              to={`/teacher/courses/${course?.id}/edit`}
                              className="btn btn--outline btn--sm"
                              aria-label={`Modifier ${course?.title ?? 'la formation'}`}
                            >
                              Modifier
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
