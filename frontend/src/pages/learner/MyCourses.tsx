import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, RotateCcw, Search } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  ProgressBar,
  Segmented,
  Skeleton,
} from '../../components/ui'
import type { CourseStatus } from '../../entities/course'
import type { Enrollment } from '../../entities/enrollment'
import { toErrorMessage } from '../../services/apiClient'
import { getMyEnrollments } from '../../services/enrollment.service'
import './MyCourses.css'

type ProgressFilter = 'all' | 'not_started' | 'in_progress' | 'completed'

const PAGE_SIZE = 6

const FILTERS: Array<{ value: ProgressFilter; label: string }> = [
  { value: 'all', label: 'Tous' },
  { value: 'not_started', label: 'Non commencés' },
  { value: 'in_progress', label: 'En cours' },
  { value: 'completed', label: 'Terminés' },
]

function getProgress(enrollment: Enrollment): { done: number; total: number; percent: number } {
  const lessons = (enrollment.course?.modules ?? []).flatMap(
    (module) => module?.lessons ?? [],
  )
  const completedIds = new Set(
    (enrollment.lessonProgress ?? [])
      .filter((item) => item?.completed)
      .map((item) => item.lessonId),
  )
  const done = lessons.filter((lesson) => completedIds.has(lesson.id)).length

  return {
    done,
    total: lessons.length,
    percent: lessons.length === 0 ? 0 : Math.round((done / lessons.length) * 100),
  }
}

function statusMeta(status: CourseStatus | undefined): {
  label: string
  tone: 'success' | 'warning' | 'danger'
} {
  if (status === 'published') return { label: 'Publiée', tone: 'success' }
  if (status === 'draft') return { label: 'Brouillon', tone: 'warning' }
  return { label: 'Archivée', tone: 'danger' }
}

export function MyCourses() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ProgressFilter>('all')
  const [page, setPage] = useState(1)

  function reload() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    getMyEnrollments(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setEnrollments(data ?? [])
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()

    return enrollments.filter((enrollment) => {
      const title = (enrollment.course?.title ?? '').toLocaleLowerCase()
      if (query && !title.includes(query)) return false

      const { percent } = getProgress(enrollment)
      if (filter === 'not_started') return percent === 0
      if (filter === 'completed') return percent === 100
      if (filter === 'in_progress') return percent > 0 && percent < 100
      return true
    })
  }, [enrollments, filter, search])

  useEffect(() => {
    setPage(1)
  }, [search, filter])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  return (
    <div className="learner-my-courses">
      <PageHeader
        eyebrow="Mon parcours"
        title="Mes cours"
        description="Suivez votre avancement et retrouver toutes vos formations inscrites."
        actions={
          <Link to="/courses" className="btn btn--outline">
            Explorer le catalogue
          </Link>
        }
      />

      {loading ? (
        <div className="learner-my-courses__grid">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Card key={index} className="learner-my-courses__skeleton">
              <Skeleton width={44} height={44} circle />
              <Skeleton width="75%" height={20} />
              <Skeleton width="55%" height={14} />
              <Skeleton height={8} />
              <Skeleton width={110} height={34} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="learner-my-courses__state">
          <Alert tone="error" title="Impossible de charger vos cours">
            {error}
          </Alert>
          <Button icon={<RotateCcw size={16} />} onClick={reload}>
            Réessayer
          </Button>
        </Card>
      ) : enrollments.length === 0 ? (
        <Card className="learner-my-courses__state">
          <EmptyState
            icon={<BookOpen size={30} />}
            title="Aucune inscription"
            description="Vous n'êtes inscrit à aucune formation pour le moment. Parcourez le catalogue pour commencer."
            action={
              <Link to="/courses" className="btn btn--primary">
                Voir les formations <ArrowRight size={16} />
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="toolbar learner-my-courses__toolbar">
            <Input
              wrapperClassName="learner-my-courses__search"
              type="search"
              placeholder="Rechercher un cours…"
              aria-label="Rechercher un cours"
              icon={<Search size={17} />}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Segmented
              label="Filtrer par progression"
              options={FILTERS}
              value={filter}
              onChange={setFilter}
            />
            <span className="learner-my-courses__count">
              {visible.length} cours affiché{visible.length > 1 ? 's' : ''}
            </span>
          </div>

          {visible.length === 0 ? (
            <Card className="learner-my-courses__state">
              <EmptyState
                icon={<Search size={30} />}
                title="Aucun résultat"
                description="Essayez un autre terme de recherche ou un autre filtre de progression."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setFilter('all')
                    }}
                  >
                    Réinitialiser les filtres
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <div className="learner-my-courses__grid">
                {paginated.map((enrollment) => {
                  const progress = getProgress(enrollment)
                  const meta = statusMeta(enrollment.course?.status)
                  const courseId = enrollment.courseId ?? enrollment.course?.id ?? ''

                  return (
                    <Card key={enrollment.id ?? courseId} className="learner-my-courses__card" hover>
                      <div className="learner-my-courses__card-head">
                        <span className="learner-my-courses__icon" aria-hidden="true">
                          <BookOpen size={21} />
                        </span>
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </div>
                      <h2 className="learner-my-courses__title">
                        {enrollment.course?.title ?? 'Formation sans titre'}
                      </h2>
                      <div className="learner-my-courses__meta">
                        <span>
                          {(enrollment.course?.modules ?? []).length} module
                          {(enrollment.course?.modules ?? []).length > 1 ? 's' : ''}
                        </span>
                        <span>
                          {progress.done}/{progress.total} leçons terminées
                        </span>
                      </div>
                      <ProgressBar value={progress.percent} />
                      <Link to={`/courses/${courseId}`} className="learner-my-courses__link">
                        Voir le cours <ArrowRight size={16} />
                      </Link>
                    </Card>
                  )
                })}
              </div>
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
                total={visible.length}
                perPage={PAGE_SIZE}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
