import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  GraduationCap,
  ListChecks,
  Route,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
} from '../../components/ui'
import type { LearningPath } from '../../entities/learning-path'
import type { CourseLevel } from '../../entities/course'
import { getLearningPathBySlug } from '../../services/learning-path.service'
import './LearningPaths.css'

const LEVEL_LABELS: Record<CourseLevel, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
}

const LEVEL_TONES: Record<CourseLevel, 'success' | 'warning' | 'danger'> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
}

export function LearningPathDetails() {
  const { slug } = useParams<{ slug: string }>()
  const pathSlug = slug ?? ''

  const [path, setPath] = useState<LearningPath | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!pathSlug) return

    const controller = new AbortController()
    let active = true

    queueMicrotask(() => {
      if (!active) return

      setLoading(true)
      setError(null)

      getLearningPathBySlug(pathSlug, controller.signal)
        .then((result) => {
          if (active) setPath(result)
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setError(
              reason instanceof Error
                ? reason.message
                : 'Impossible de charger ce parcours.',
            )
            setPath(null)
          }
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [pathSlug, reloadKey])

  const courses = path?.courses ?? []
  const totalHours = courses.length * 6

  if (loading) {
    return (
      <div className="container path-detail path-detail--loading">
        <Skeleton width="22%" height={16} />
        <Skeleton width="55%" height={44} />
        <Skeleton width="80%" height={16} />
        <div className="path-detail__stats">
          <Skeleton height={92} />
          <Skeleton height={92} />
          <Skeleton height={92} />
        </div>
        <Skeleton height={220} />
      </div>
    )
  }

  if (error || !path) {
    return (
      <div className="container path-detail">
        <div className="paths-state">
          <Alert tone="error" title="Parcours indisponible">
            {error ?? "Ce parcours n'existe pas ou n'est plus accessible."}
          </Alert>
          <div className="paths-state__actions">
            <Button
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Réessayer
            </Button>
            <Link to="/paths" className="btn btn--primary">
              Voir tous les parcours
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="path-detail-page">
      <div className="container">
        <Link to="/paths" className="path-detail__back">
          <ArrowLeft size={16} /> Tous les parcours
        </Link>

        <section className="path-detail__hero">
          <div className="path-detail__hero-main">
            <Badge tone="info" className="path-detail__badge">
              <Route size={14} /> Parcours métier
            </Badge>
            <h1>{path.title}</h1>
            <p>
              {path.description ??
                'Un parcours complet pour acquérir les compétences du métier.'}
            </p>
            <div className="path-detail__techs">
              {path.technologies.map((technology) => (
                <Badge key={technology} tone="neutral">
                  {technology}
                </Badge>
              ))}
            </div>
            <div className="path-detail__actions">
              <Link to={`/courses?track=${path.slug}`} className="btn btn--primary btn--lg">
                Voir les formations <ArrowRight size={18} />
              </Link>
              <Link to="/courses" className="btn btn--outline btn--lg">
                Explorer le catalogue
              </Link>
            </div>
          </div>

          <div className="path-detail__stats">
            <Card padding="md" className="path-stat">
              <BookOpen size={22} />
              <div>
                <strong>{courses.length}</strong>
                <span>formations recommandées</span>
              </div>
            </Card>
            <Card padding="md" className="path-stat">
              <Clock3 size={22} />
              <div>
                <strong>≈ {totalHours} h</strong>
                <span>de contenu estimé</span>
              </div>
            </Card>
            <Card padding="md" className="path-stat">
              <ListChecks size={22} />
              <div>
                <strong>{path.skills.length}</strong>
                <span>compétences visées</span>
              </div>
            </Card>
          </div>
        </section>

        <div className="path-detail__grid">
          <Card padding="lg" className="path-detail__block">
            <div className="path-detail__block-head">
              <Target size={20} />
              <h2>Objectifs pédagogiques</h2>
            </div>
            <ul className="path-detail__list">
              {path.objectives.map((objective) => (
                <li key={objective}>
                  <Check size={16} aria-hidden="true" /> {objective}
                </li>
              ))}
            </ul>
          </Card>

          <Card padding="lg" className="path-detail__block">
            <div className="path-detail__block-head">
              <GraduationCap size={20} />
              <h2>Compétences attendues</h2>
            </div>
            <ul className="path-detail__list">
              {path.skills.map((skill) => (
                <li key={skill}>
                  <Sparkles size={16} aria-hidden="true" /> {skill}
                </li>
              ))}
            </ul>
          </Card>

          <Card padding="lg" className="path-detail__block">
            <div className="path-detail__block-head">
              <Wrench size={20} />
              <h2>Prérequis</h2>
            </div>
            <ul className="path-detail__list">
              {path.prerequisites.map((prerequisite) => (
                <li key={prerequisite}>
                  <Check size={16} aria-hidden="true" /> {prerequisite}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <section className="path-detail__courses">
          <div className="path-detail__courses-head">
            <div>
              <span className="paths-content__eyebrow">Ordre recommandé</span>
              <h2>Votre feuille de route</h2>
              <p>
                Suivez ces formations étape par étape pour progresser de manière
                cohérente.
              </p>
            </div>
            <Badge tone="primary" dot>
              {courses.length} étapes
            </Badge>
          </div>

          {courses.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={30} />}
              title="Les formations arrivent bientôt"
              description="Ce parcours est en cours de préparation par l’équipe pédagogique."
            />
          ) : (
            <ol className="path-steps">
              {courses.map((course, index) => (
                <li key={course.id}>
                  <Link
                    to={`/courses/${course.id}`}
                    className="path-step"
                  >
                    <span className="path-step__index">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="path-step__body">
                      <div className="path-step__badges">
                        <Badge tone={LEVEL_TONES[course.level]}>
                          {LEVEL_LABELS[course.level]}
                        </Badge>
                        {course.is_required && (
                          <Badge tone="neutral">Obligatoire</Badge>
                        )}
                      </div>
                      <h3>{course.title}</h3>
                      <p>
                        {course.description ??
                          'Formation recommandée pour ce parcours.'}
                      </p>
                      {course.technologies && course.technologies.length > 0 && (
                        <div className="path-step__techs">
                          {course.technologies.map((technology) => (
                            <span key={technology}>{technology}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="path-step__arrow" aria-hidden="true">
                      <ArrowRight size={18} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
