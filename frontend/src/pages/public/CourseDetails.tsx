import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  GraduationCap,
  Layers3,
  PlayCircle,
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
  PageHeader,
  ProgressBar,
  Skeleton,
  StatCard,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import type {
  CourseDetails as CourseDetailsEntity,
  CourseLevel,
  CourseStatus,
} from '../../entities/course'
import type { Enrollment } from '../../entities/enrollment'
import { completeLesson, enrollToCourse, getMyEnrollments } from '../../services/enrollment.service'
import { getCourseById } from '../../services/course.service'
import { ExercisePlayer } from '../../components/exercises/ExercisePlayer'
import { QuizPlayer } from '../../components/quizzes/QuizPlayer'
import './CourseDetails.css'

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

const STATUS_LABELS: Record<CourseStatus, string> = {
  draft: 'Brouillon',
  published: 'Publié',
  archived: 'Archivé',
}

const STATUS_TONES: Record<CourseStatus, 'neutral' | 'warning' | 'success'> = {
  draft: 'warning',
  published: 'success',
  archived: 'neutral',
}

function publishedLabel(value: string | null): string {
  if (!value) return 'Disponible maintenant'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Disponible maintenant'
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export function CourseDetails() {
  const { id } = useParams<{ id: string }>()
  const courseId = id ?? ''
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null)
  const [course, setCourse] = useState<CourseDetailsEntity | null>(null)
  const [courseLoading, setCourseLoading] = useState(true)
  const [courseError, setCourseError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false)
  const [enrollmentsReload, setEnrollmentsReload] = useState(0)
  const [enrolling, setEnrolling] = useState(false)
  const [pendingLesson, setPendingLesson] = useState<string | null>(null)
  const [openModules, setOpenModules] = useState<string[]>([])
  const [initializedCourseId, setInitializedCourseId] = useState<string | null>(null)

  useEffect(() => {
    if (!courseId) return

    const controller = new AbortController()
    let active = true

    queueMicrotask(() => {
      if (!active) return

      setCourseLoading(true)
      setCourseError(null)

      getCourseById(courseId, controller.signal)
        .then((result) => {
          if (active) setCourse(result)
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setCourseError(reason instanceof Error ? reason.message : 'Impossible de charger ce cours.')
          }
        })
        .finally(() => {
          if (active) setCourseLoading(false)
        })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [courseId, reloadKey])

  useEffect(() => {
    if (!isAuthenticated || authLoading || !courseId) return

    const controller = new AbortController()
    let active = true

    queueMicrotask(() => {
      if (!active) return

      setEnrollmentsLoading(true)

      getMyEnrollments(controller.signal)
        .then((list) => {
          if (active) setEnrollments(list ?? [])
        })
        .catch(() => {
          if (active && !controller.signal.aborted) setEnrollments([])
        })
        .finally(() => {
          if (active) setEnrollmentsLoading(false)
        })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [isAuthenticated, authLoading, courseId, enrollmentsReload])

  const activeCourse = course?.id === courseId ? course : null
  const coursePending = Boolean(courseId) && (courseLoading || course?.id !== courseId)

  if (activeCourse && initializedCourseId !== activeCourse.id) {
    setInitializedCourseId(activeCourse.id)
    const firstModule = activeCourse.modules?.[0]
    setOpenModules(firstModule ? [firstModule.id] : [])
  }

  const modules = activeCourse?.modules ?? []
  const totalLessons = modules.reduce(
    (total, module) => total + (module.lessons ?? []).length,
    0,
  )
  const visibleEnrollments = isAuthenticated && !authLoading ? enrollments : []
  const enrollment = visibleEnrollments.find((item) => item.courseId === (activeCourse?.id ?? '')) ?? null
  const enrollmentSyncing = isAuthenticated && !authLoading && enrollmentsLoading
  const completedIds = new Set(
    (enrollment?.lessonProgress ?? []).filter((item) => item.completed).map((item) => item.lessonId),
  )
  const completedCount = modules.reduce(
    (total, module) => total + (module.lessons ?? []).filter((lesson) => completedIds.has(lesson.id)).length,
    0,
  )
  const progress = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0

  async function handleEnroll() {
    if (!activeCourse) return
    setEnrolling(true)

    try {
      await enrollToCourse(activeCourse.id)
      setFeedback({ tone: 'success', message: 'Inscription confirmée. Bon apprentissage !' })
      setEnrollmentsReload((value) => value + 1)
    } catch (reason: unknown) {
      setFeedback({
        tone: 'error',
        message: reason instanceof Error ? reason.message : "Impossible de s'inscrire à ce cours.",
      })
    } finally {
      setEnrolling(false)
    }
  }

  async function handleComplete(lessonId: string) {
    if (!enrollment) return
    setPendingLesson(lessonId)

    try {
      await completeLesson(enrollment.id, lessonId)
      setFeedback({ tone: 'success', message: 'Leçon marquée comme terminée.' })
      setEnrollmentsReload((value) => value + 1)
    } catch (reason: unknown) {
      setFeedback({
        tone: 'error',
        message: reason instanceof Error ? reason.message : 'Impossible de mettre à jour la progression.',
      })
    } finally {
      setPendingLesson(null)
    }
  }

  function toggleModule(moduleId: string) {
    setOpenModules((current) =>
      current.includes(moduleId)
        ? current.filter((item) => item !== moduleId)
        : [...current, moduleId],
    )
  }

  return (
    <div className="details-page">
      <div className="container">
        <PageHeader
          eyebrow="Catalogue"
          title="Détail du cours"
          actions={
            <Link to="/courses" className="btn btn--ghost">
              <ArrowLeft size={16} /> Retour au catalogue
            </Link>
          }
        />
      </div>

      {feedback && (
        <div className="container details-feedback">
          <Alert tone={feedback.tone}>{feedback.message}</Alert>
        </div>
      )}

      {coursePending ? (
        <div className="container details-loading">
          <Skeleton width="35%" height={18} />
          <Skeleton width="70%" height={44} />
          <Skeleton width="55%" height={18} />
          <Skeleton width="100%" height={110} />
          <div className="details-loading__grid">
            <Skeleton height={92} />
            <Skeleton height={92} />
            <Skeleton height={92} />
          </div>
        </div>
      ) : courseError || !activeCourse ? (
        <div className="container details-state">
          <Alert tone="error" title="Cours indisponible">
            {!courseId
              ? 'Identifiant du cours introuvable.'
              : (courseError ?? "Ce cours n'existe pas ou n'est plus accessible.")}
          </Alert>
          <div className="details-state__actions">
            <Button
              variant="outline"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Réessayer
            </Button>
            <Link to="/courses" className="btn btn--primary">
              Retour au catalogue
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="container">
            <section className="details-hero">
              <div className="details-hero__main">
                {activeCourse.image_url && (
                  <img
                    className="details-hero__image"
                    src={activeCourse.image_url}
                    alt={`Image du cours ${activeCourse.title}`}
                  />
                )}
                <div className="details-hero__badges">
                  <Badge tone={LEVEL_TONES[activeCourse.level]}>{LEVEL_LABELS[activeCourse.level]}</Badge>
                  <Badge tone={STATUS_TONES[activeCourse.status]} dot>
                    {STATUS_LABELS[activeCourse.status]}
                  </Badge>
                  <Badge tone="info">
                    <Sparkles size={13} /> Cours en ligne
                  </Badge>
                </div>
                <h1 className="details-hero__title">{activeCourse.title}</h1>
                <p className="details-hero__description">
                  {activeCourse.description ?? 'Un parcours complet pour progresser étape par étape.'}
                </p>
                <div className="details-hero__meta">
                  <span><GraduationCap size={16} /> Par {activeCourse.creator?.name ?? 'l’équipe pédagogique'}</span>
                  <span><Clock3 size={16} /> Publié le {publishedLabel(activeCourse.published_at)}</span>
                </div>
                <div className="details-hero__actions">
                  {enrollment ? (
                    <Badge tone="success" dot className="details-hero__enrolled">
                      Inscrit à ce cours
                    </Badge>
                  ) : !isAuthenticated ? (
                    <Link to="/login" className="btn btn--primary btn--lg">
                      Connectez-vous pour vous inscrire <ArrowRight size={18} />
                    </Link>
                  ) : user?.role === 'learner' ? (
                    <Button
                      size="lg"
                      loading={enrolling}
                      onClick={handleEnroll}
                      icon={<BookOpen size={18} />}
                    >
                      S’inscrire à ce cours
                    </Button>
                  ) : (
                    <Button size="lg" variant="outline" disabled>
                      Espace apprenant requis
                    </Button>
                  )}
                  <Link to="/courses" className="btn btn--outline btn--lg">
                    Voir d’autres cours
                  </Link>
                </div>
              </div>

              <div className="details-hero__stats">
                <StatCard
                  label="Modules"
                  value={modules.length}
                  hint="Des étapes structurées"
                  icon={<Layers3 size={22} />}
                />
                <StatCard
                  label="Leçons"
                  value={totalLessons}
                  hint="À votre rythme"
                  tone="info"
                  icon={<PlayCircle size={22} />}
                />
                <StatCard
                  label="Niveau"
                  value={LEVEL_LABELS[activeCourse.level]}
                  hint="Accessible et progressif"
                  tone="success"
                  icon={<GraduationCap size={22} />}
                />
              </div>
            </section>

            {enrollment && (
              <Card padding="lg" className="details-progress">
                <div className="details-progress__head">
                  <div>
                    <h2>Votre progression</h2>
                    <p>
                      {completedCount} leçon{completedCount > 1 ? 's' : ''} terminée
                      {completedCount > 1 ? 's' : ''} sur {totalLessons}
                    </p>
                  </div>
                  {enrollmentSyncing && <span className="details-progress__sync">Mise à jour…</span>}
                </div>
                <ProgressBar value={progress} label="Avancement du cours" />
              </Card>
            )}

            <section className="details-skills">
              <div className="details-skills__grid">
                <Card padding="lg" className="details-skills__card">
                  <div className="details-skills__head">
                    <Target size={20} />
                    <h2>Objectifs pédagogiques</h2>
                  </div>
                  {activeCourse.objectives && activeCourse.objectives.length > 0 ? (
                    <ul className="details-skills__list">
                      {activeCourse.objectives.map((objective) => (
                        <li key={objective}>
                          <Check size={15} aria-hidden="true" /> {objective}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="details-skills__empty">
                      Les objectifs de cette formation seront précisés par
                      l’enseignant.
                    </p>
                  )}
                </Card>

                <Card padding="lg" className="details-skills__card">
                  <div className="details-skills__head">
                    <Sparkles size={20} />
                    <h2>Compétences attendues</h2>
                  </div>
                  {activeCourse.skills && activeCourse.skills.length > 0 ? (
                    <ul className="details-skills__list">
                      {activeCourse.skills.map((skill) => (
                        <li key={skill}>
                          <Check size={15} aria-hidden="true" /> {skill}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="details-skills__empty">
                      Les compétences visées seront bientôt disponibles.
                    </p>
                  )}
                </Card>

                <Card padding="lg" className="details-skills__card">
                  <div className="details-skills__head">
                    <Wrench size={20} />
                    <h2>Prérequis et technologies</h2>
                  </div>
                  {activeCourse.prerequisites && activeCourse.prerequisites.length > 0 ? (
                    <ul className="details-skills__list">
                      {activeCourse.prerequisites.map((prerequisite) => (
                        <li key={prerequisite}>
                          <Check size={15} aria-hidden="true" /> {prerequisite}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="details-skills__empty">
                      Aucun prérequis particulier n’est exigé.
                    </p>
                  )}
                  {activeCourse.technologies && activeCourse.technologies.length > 0 && (
                    <div className="details-skills__techs">
                      {activeCourse.technologies.map((technology) => (
                        <Badge key={technology} tone="neutral">
                          {technology}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {activeCourse.learning_paths && activeCourse.learning_paths.length > 0 && (
                <Card padding="md" className="details-skills__paths">
                  <span>Ce cours fait partie du parcours :</span>
                  <div>
                    {activeCourse.learning_paths.map((path) => (
                      <Link
                        key={path.id}
                        to={`/paths/${path.slug}`}
                        className="details-skills__path-link"
                      >
                        <GraduationCap size={15} /> {path.title}
                      </Link>
                    ))}
                  </div>
                </Card>
              )}
            </section>

            <section className="details-content">
              <div className="details-content__head">
                <div>
                  <span className="details-content__eyebrow">Sommaire</span>
                  <h2>Chapitres et contenu du cours</h2>
                  <p>Ouvrez un chapitre pour lire les titres, descriptions et contenus des leçons.</p>
                </div>
                {enrollment && (
                  <Badge tone="primary" dot>
                    {completedCount}/{totalLessons} leçons terminées
                  </Badge>
                )}
              </div>

              {modules.length === 0 ? (
                <EmptyState
                  icon={<Layers3 size={30} />}
                  title="Le sommaire arrive bientôt"
                  description="L’enseignant est en train de préparer les modules de ce cours."
                />
              ) : (
                <div className="details-modules">
                  {modules.map((module, index) => {
                    const isOpen = openModules.includes(module.id)
                    const lessons = module.lessons ?? []
                    const panelId = `details-module-panel-${module.id}`

                    return (
                      <Card key={module.id} padding="none" className="details-module">
                        <button
                          type="button"
                          className="details-module__trigger"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleModule(module.id)}
                        >
                          <span className="details-module__index">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="details-module__heading">
                            <strong>{module.title}</strong>
                            <small>
                              {lessons.length} leçon{lessons.length > 1 ? 's' : ''}
                            </small>
                          </span>
                          <ChevronDown
                            size={19}
                            className={`details-module__chevron ${isOpen ? 'details-module__chevron--open' : ''}`}
                          />
                        </button>
                        <div id={panelId} className="details-module__panel" hidden={!isOpen}>
                          {module.description?.trim() ? (
                            <p className="details-module__description">{module.description}</p>
                          ) : null}
                          {lessons.length === 0 ? (
                            <p className="details-module__empty">
                              Aucune leçon dans ce module pour le moment.
                            </p>
                          ) : (
                            <ul className="details-lessons">
                              {lessons.map((lesson) => {
                                const done = completedIds.has(lesson.id)
                                return (
                                  <li className="details-lesson" key={lesson.id}>
                                    <span className="details-lesson__icon" aria-hidden="true">
                                      {done ? <Check size={18} /> : <PlayCircle size={18} />}
                                    </span>
                                    <div className="details-lesson__info">
                                      <strong>{lesson.title}</strong>
                                      {lesson.content?.trim() ? (
                                        <p>{lesson.content}</p>
                                      ) : null}
                                    </div>
                                    <div className="details-lesson__actions">
                                      {enrollment &&
                                        (done ? (
                                          <Badge tone="success">
                                            <Check size={14} /> Terminée
                                          </Badge>
                                        ) : (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            loading={pendingLesson === lesson.id}
                                            icon={<CheckCircle2 size={15} />}
                                            onClick={() => handleComplete(lesson.id)}
                                          >
                                            Marquer comme terminée
                                          </Button>
                                        ))}
                                    </div>
                                    {(lesson.exercises ?? []).length > 0 ? (
                                      <div className="details-lesson__exercises">
                                        {(lesson.exercises ?? []).map((exercise) => (
                                          <ExercisePlayer key={exercise.id} exercise={exercise} onSubmitted={() => setEnrollmentsReload((n) => n + 1)} />
                                        ))}
                                      </div>
                                    ) : null}
                                    {(lesson.quizzes ?? []).length > 0 ? (
                                      <div className="details-lesson__exercises">
                                        {(lesson.quizzes ?? []).map((quiz) => (
                                          <QuizPlayer key={quiz.id} quiz={quiz} onCompleted={() => setEnrollmentsReload((n) => n + 1)} />
                                        ))}
                                      </div>
                                    ) : null}
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                        </div>
                      </Card>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
