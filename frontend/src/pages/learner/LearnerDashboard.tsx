import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  Skeleton,
  StatCard,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import type { CourseStatus } from '../../entities/course'
import type { Enrollment } from '../../entities/enrollment'
import { toErrorMessage } from '../../services/apiClient'
import { getMyEnrollments } from '../../services/enrollment.service'
import './LearnerDashboard.css'

interface CourseProgress {
  done: number
  total: number
  percent: number
}

function getProgress(enrollment: Enrollment): CourseProgress {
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

export function LearnerDashboard() {
  const { user } = useAuth()
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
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

  const stats = useMemo(() => {
    const progresses = enrollments.map(getProgress)
    const done = progresses.reduce((sum, item) => sum + item.done, 0)
    const total = progresses.reduce((sum, item) => sum + item.total, 0)

    return {
      courses: enrollments.length,
      done,
      percent: total === 0 ? 0 : Math.round((done / total) * 100),
    }
  }, [enrollments])

  const recent = useMemo(
    () =>
      [...enrollments]
        .sort((a, b) =>
          String(b?.createdAt ?? '').localeCompare(String(a?.createdAt ?? '')),
        )
        .slice(0, 3),
    [enrollments],
  )

  return (
    <div className="learner-dashboard">
      <PageHeader
        eyebrow="Espace apprenant"
        title={`Bonjour${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
        description="Retrouvez votre progression et reprenez vos formations là où vous vous êtes arrêté."
        actions={
          <Link to="/my-courses" className="btn btn--outline">
            <BookOpen size={16} /> Mes cours
          </Link>
        }
      />

      {loading ? (
        <>
          <div className="learner-stats">
            <StatCard label="Cours suivis" value="—" icon={<BookOpen size={22} />} loading />
            <StatCard
              label="Leçons terminées"
              value="—"
              icon={<CheckCircle2 size={22} />}
              tone="success"
              loading
            />
            <StatCard
              label="Progression globale"
              value="—"
              icon={<TrendingUp size={22} />}
              tone="info"
              loading
            />
          </div>
          <div className="learner-section">
            <div className="learner-section__head">
              <Skeleton width={180} height={22} />
              <Skeleton width={110} height={16} />
            </div>
            <div className="learner-course-grid">
              {[0, 1, 2].map((index) => (
                <Card key={index} className="learner-skeleton-card">
                  <Skeleton width={44} height={44} circle />
                  <Skeleton width="70%" height={20} />
                  <Skeleton width="45%" height={14} />
                  <Skeleton height={8} />
                  <Skeleton width="40%" height={32} />
                </Card>
              ))}
            </div>
          </div>
        </>
      ) : error ? (
        <Card className="learner-error">
          <Alert tone="error" title="Impossible de charger vos cours">
            {error}
          </Alert>
          <Button variant="outline" icon={<RotateCcw size={16} />} onClick={reload}>
            Réessayer
          </Button>
        </Card>
      ) : enrollments.length === 0 ? (
        <Card className="learner-empty">
          <EmptyState
            icon={<GraduationCap size={30} />}
            title="Votre parcours commence ici"
            description="Inscrivez-vous à une formation pour suivre vos progrès et retrouver vos cours dans cet espace."
            action={
              <Link to="/courses" className="btn btn--primary">
                Découvrir les formations <ArrowRight size={16} />
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="learner-welcome">
            <div className="learner-welcome__glow" aria-hidden="true" />
            <div className="learner-welcome__content">
              <span className="learner-welcome__eyebrow">
                <Sparkles size={14} /> Votre progression
              </span>
              <strong>{stats.percent}%</strong>
              <p>
                {stats.done} leçon{stats.done > 1 ? 's' : ''} terminée
                {stats.done > 1 ? 's' : ''} sur l'ensemble de vos formations.
              </p>
            </div>
            <ProgressBar value={stats.percent} showValue={false} />
          </div>

          <div className="learner-stats">
            <StatCard
              label="Cours suivis"
              value={stats.courses}
              icon={<BookOpen size={22} />}
              hint="Formations auxquelles vous êtes inscrit"
            />
            <StatCard
              label="Leçons terminées"
              value={stats.done}
              icon={<CheckCircle2 size={22} />}
              tone="success"
              hint="Toutes formations confondues"
            />
            <StatCard
              label="Progression globale"
              value={`${stats.percent}%`}
              icon={<TrendingUp size={22} />}
              tone="info"
              hint="Leçons validées / leçons disponibles"
            />
          </div>

          <section className="learner-section">
            <div className="learner-section__head">
              <div>
                <span className="learner-section__eyebrow">Reprendre le fil</span>
                <h2>Cours récents</h2>
              </div>
              <Link to="/my-courses" className="learner-section__link">
                Voir tous mes cours <ArrowRight size={15} />
              </Link>
            </div>

            <div className="learner-course-grid">
              {recent.map((enrollment) => {
                const progress = getProgress(enrollment)
                const meta = statusMeta(enrollment.course?.status)
                const title = enrollment.course?.title ?? 'Formation sans titre'
                const courseId = enrollment.courseId ?? enrollment.course?.id ?? ''

                return (
                  <Card key={enrollment.id ?? courseId} className="learner-course-card" hover>
                    <div className="learner-course-card__top">
                      <span className="learner-course-card__icon" aria-hidden="true">
                        <BookOpen size={22} />
                      </span>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <h3 className="learner-course-card__title">{title}</h3>
                    <p className="learner-course-card__meta">
                      {progress.total} leçon{progress.total > 1 ? 's' : ''} au total
                    </p>
                    <ProgressBar
                      value={progress.percent}
                      label={`${progress.done}/${progress.total} leçons terminées`}
                    />
                    <div className="learner-course-card__footer">
                      <Link to={`/courses/${courseId}`} className="learner-course-card__link">
                        Continuer <ArrowRight size={16} />
                      </Link>
                    </div>
                  </Card>
                )
              })}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
