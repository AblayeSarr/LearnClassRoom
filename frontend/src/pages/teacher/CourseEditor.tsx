import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Archive,
  BookOpen,
  ClipboardList,
  Code2,
  FileText,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui'
import { ExerciseEditor } from '../../components/exercises/ExerciseEditor'
import { QuizEditor } from '../../components/quizzes/QuizEditor'
import type { Exercise } from '../../entities/exercise'
import type { QuizSummary } from '../../entities/quiz'
import type { Pagination as PaginationData } from '../../entities/api'
import type { CourseEnrollmentSummary } from '../../entities/enrollment'
import { useAuth } from '../../contexts/useAuth'
import { useToast } from '../../hooks/useToast'
import type {
  CourseDetails,
  CourseLevel,
  CourseStatus,
} from '../../entities/course'
import { toErrorMessage } from '../../services/apiClient'
import { enrollLearner, getCourseEnrollments } from '../../services/enrollment.service'
import {
  archiveCourse,
  createLesson,
  createModule,
  deleteLesson,
  deleteModule,
  getManagedCourseById,
  publishCourse,
  updateCourse,
  updateLesson,
  updateModule,
} from '../../services/course.service'
import './CourseEditor.css'

interface ConfirmState {
  kind: 'module' | 'lesson' | 'publish' | 'archive'
  id?: string
  moduleId?: string
  label: string
}

interface ModuleModalState {
  mode: 'create' | 'edit'
  moduleId?: string
  title: string
  description: string
}

interface LessonModalState {
  moduleId: string
  lessonId?: string
  title: string
  content: string
  position: string
}

const LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

function toLines(values: string[] | undefined): string {
  return (values ?? []).join('\n')
}

function fromLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function statusMeta(status: CourseStatus | undefined): {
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

export function CourseEditor() {
  const { id } = useParams<{ id: string }>()
  const courseId = id ?? ''
  const { user } = useAuth()
  const toast = useToast()
  const basePath = user?.role === 'admin' ? '/admin' : '/teacher'

  const [course, setCourse] = useState<CourseDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [savingCourse, setSavingCourse] = useState(false)
  const [modalBusy, setModalBusy] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [moduleModal, setModuleModal] = useState<ModuleModalState | null>(null)
  const [lessonModal, setLessonModal] = useState<LessonModalState | null>(null)
  const [exerciseState, setExerciseState] = useState<{ lessonId: string; exercise: Exercise | null } | null>(null)
  const [quizState, setQuizState] = useState<{ lessonId: string; quiz: QuizSummary | null } | null>(null)
  const [moduleExercise, setModuleExercise] = useState<{ moduleId: string; lessons: Array<{ id: string; title: string }> } | null>(null)
  const [moduleError, setModuleError] = useState('')
  const [lessonError, setLessonError] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [level, setLevel] = useState<CourseLevel>('beginner')
  const [technologies, setTechnologies] = useState('')
  const [skills, setSkills] = useState('')
  const [objectives, setObjectives] = useState('')
  const [prerequisites, setPrerequisites] = useState('')
  const [enrollments, setEnrollments] = useState<CourseEnrollmentSummary[]>([])
  const [enrollmentPagination, setEnrollmentPagination] =
    useState<PaginationData | null>(null)
  const [enrollmentPage, setEnrollmentPage] = useState(1)
  const [enrollmentReload, setEnrollmentReload] = useState(0)
  const [enrollmentLoading, setEnrollmentLoading] = useState(false)
  const [enrollmentError, setEnrollmentError] = useState('')
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [learnerId, setLearnerId] = useState('')
  const [enrolling, setEnrolling] = useState(false)

  function reload() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    getManagedCourseById(courseId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setCourse(data ?? null)
        setTitle(data?.title ?? '')
        setDescription(data?.description ?? '')
        setImageUrl(data?.image_url ?? '')
        setLevel(data?.level ?? 'beginner')
        setTechnologies(toLines(data?.technologies))
        setSkills(toLines(data?.skills))
        setObjectives(toLines(data?.objectives))
        setPrerequisites(toLines(data?.prerequisites))
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [courseId, reloadKey])

  useEffect(() => {
    if (!courseId) return

    const controller = new AbortController()

    queueMicrotask(() => {
      setEnrollmentLoading(true)
      setEnrollmentError('')

      getCourseEnrollments(
        courseId,
        { page: enrollmentPage, perPage: 8 },
        controller.signal,
      )
        .then((result) => {
          if (controller.signal.aborted) return
          setEnrollments(result.enrollments ?? [])
          setEnrollmentPagination(result.pagination ?? null)
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) {
            setEnrollmentError(toErrorMessage(cause))
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setEnrollmentLoading(false)
        })
    })

    return () => controller.abort()
  }, [courseId, enrollmentPage, enrollmentReload])

  async function refreshCourse(): Promise<void> {
    const data = await getManagedCourseById(courseId)
    setCourse(data)
  }

  function handleImageFile(file: File | undefined) {
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  async function handleSaveCourse() {
    if (!title.trim()) {
      toast.warning('Le titre de la formation est obligatoire.')
      return
    }

    setSavingCourse(true)

    try {
      const technologyList = fromLines(technologies)
      const skillList = fromLines(skills)
      const objectiveList = fromLines(objectives)
      const prerequisiteList = fromLines(prerequisites)

      await updateCourse(courseId, {
        title: title.trim(),
        description: description.trim(),
        level,
        imageUrl: imageUrl.trim() || null,
        technologies: technologyList.length > 0 ? technologyList : null,
        skills: skillList.length > 0 ? skillList : null,
        objectives: objectiveList.length > 0 ? objectiveList : null,
        prerequisites:
          prerequisiteList.length > 0 ? prerequisiteList : null,
      })
      await refreshCourse()
      toast.success('Formation mise à jour.')
    } catch (cause: unknown) {
      toast.error(toErrorMessage(cause))
    } finally {
      setSavingCourse(false)
    }
  }

  async function handleConfirm() {
    if (!confirm) return

    setBusy(true)

    try {
      if (confirm.kind === 'module' && confirm.id) {
        await deleteModule(confirm.id)
      } else if (confirm.kind === 'lesson' && confirm.id) {
        await deleteLesson(confirm.id)
      } else if (confirm.kind === 'publish') {
        await publishCourse(courseId)
      } else if (confirm.kind === 'archive') {
        await archiveCourse(courseId)
      }

      await refreshCourse()
      toast.success(
        confirm.kind === 'module'
          ? 'Module supprimé.'
          : confirm.kind === 'lesson'
            ? 'Leçon supprimée.'
            : confirm.kind === 'publish'
              ? 'Formation publiée.'
              : 'Formation archivée.',
      )
      setConfirm(null)
    } catch (cause: unknown) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleModuleSubmit() {
    if (!moduleModal) return

    const value = moduleModal.title.trim()
    if (!value) {
      setModuleError('Le titre du module est obligatoire.')
      return
    }

    const description = moduleModal.description.trim()

    setModalBusy(true)
    setModuleError('')

    try {
      if (moduleModal.mode === 'edit' && moduleModal.moduleId) {
        await updateModule(moduleModal.moduleId, { title: value, description: description || null })
      } else {
        await createModule(courseId, { title: value, description: description || null })
      }
      await refreshCourse()
      toast.success(
        moduleModal.mode === 'edit' ? 'Module renommé.' : 'Module ajouté.',
      )
      setModuleModal(null)
    } catch (cause: unknown) {
      setModuleError(toErrorMessage(cause))
    } finally {
      setModalBusy(false)
    }
  }

  async function handleLessonSubmit() {
    if (!lessonModal) return

    const value = lessonModal.title.trim()
    if (!value) {
      setLessonError('Le titre de la leçon est obligatoire.')
      return
    }

    const content = lessonModal.content.trim()
    const position = lessonModal.position.trim()
    const positionValue = position !== '' && Number.isFinite(Number(position))
      ? Number(position)
      : undefined

    setModalBusy(true)
    setLessonError('')

    try {
      if (lessonModal.lessonId) {
        await updateLesson(lessonModal.lessonId, {
          title: value,
          content: content || null,
          ...(positionValue !== undefined ? { position: positionValue } : {}),
        })
      } else {
        await createLesson(lessonModal.moduleId, {
          title: value,
          ...(content ? { content } : {}),
          ...(positionValue !== undefined ? { position: positionValue } : {}),
        })
      }
      await refreshCourse()
      toast.success(
        lessonModal.lessonId ? 'Leçon mise à jour.' : 'Leçon ajoutée.',
      )
      setLessonModal(null)
    } catch (cause: unknown) {
      setLessonError(toErrorMessage(cause))
    } finally {
      setModalBusy(false)
    }
  }

  async function handleEnrollLearner() {
    const value = learnerId.trim()

    if (!value) {
      toast.warning('Saisissez l’identifiant de l’apprenant.')
      return
    }

    setEnrolling(true)

    try {
      await enrollLearner(courseId, value)
      toast.success('Apprenant inscrit à la formation.')
      setEnrollOpen(false)
      setLearnerId('')
      setEnrollmentPage(1)
      setEnrollmentReload((current) => current + 1)
    } catch (cause: unknown) {
      toast.error(toErrorMessage(cause))
    } finally {
      setEnrolling(false)
    }
  }

  const meta = statusMeta(course?.status)
  const modules = [...(course?.modules ?? [])].sort(
    (a, b) => (a?.position ?? 0) - (b?.position ?? 0),
  )
  const lessonsCount = modules.reduce(
    (sum, module) => sum + (module?.lessons ?? []).length,
    0,
  )

  const confirmMessage = confirm
    ? confirm.kind === 'publish'
      ? 'Publier cette formation ? Elle sera visible par les apprenants.'
      : confirm.kind === 'archive'
        ? 'Archiver cette formation ? Elle sera retirée du catalogue.'
        : confirm.kind === 'module'
          ? `Supprimer le module « ${confirm.label} » et toutes ses leçons ?`
          : `Supprimer la leçon « ${confirm.label} » ?`
    : ''

  return (
    <div className="teacher-editor">
      <PageHeader
        eyebrow="Édition de formation"
        title={course?.title ?? 'Modifier la formation'}
        description="Gérez les informations, les modules et les leçons de cette formation."
        backTo={`${basePath}/courses`}
        backLabel="Retour aux formations"
        actions={
          <>
            {course?.status !== 'published' && (
              <Button
                variant="success"
                icon={<Send size={16} />}
                disabled={busy}
                onClick={() =>
                  setConfirm({
                    kind: 'publish',
                    label: course?.title ?? 'la formation',
                  })
                }
              >
                Publier
              </Button>
            )}
            {course?.status !== 'archived' && (
              <Button
                variant="outline"
                icon={<Archive size={16} />}
                disabled={busy}
                onClick={() =>
                  setConfirm({
                    kind: 'archive',
                    label: course?.title ?? 'la formation',
                  })
                }
              >
                Archiver
              </Button>
            )}
          </>
        }
      />

      {loading ? (
        <div className="teacher-editor__loading">
          <Card className="teacher-editor__skeleton-block">
            <Skeleton width={180} height={22} />
            <Skeleton height={14} />
            <Skeleton height={42} />
            <Skeleton height={90} />
            <Skeleton width={140} height={38} />
          </Card>
          <Card className="teacher-editor__skeleton-block">
            <Skeleton width={130} height={22} />
            <Skeleton height={64} />
            <Skeleton height={64} />
          </Card>
        </div>
      ) : error ? (
        <Card className="teacher-editor__state">
          <Alert tone="error" title="Impossible de charger la formation">
            {error}
          </Alert>
          <Button variant="outline" icon={<RotateCcw size={16} />} onClick={reload}>
            Réessayer
          </Button>
        </Card>
      ) : !course ? (
        <Card className="teacher-editor__state">
          <EmptyState
            icon={<BookOpen size={30} />}
            title="Formation introuvable"
            description="Cette formation n'existe pas ou n'est plus accessible."
            action={
              <Link to={`${basePath}/courses`} className="btn btn--primary">
                Retour aux formations
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="teacher-editor__meta">
            <Badge tone={meta.tone} dot>
              {meta.label}
            </Badge>
            <span className="teacher-editor__meta-item">
              Niveau : <strong>{course.level ?? '—'}</strong>
            </span>
            <span className="teacher-editor__meta-item">
              {modules.length} module{modules.length > 1 ? 's' : ''} · {lessonsCount} leçon
              {lessonsCount > 1 ? 's' : ''}
            </span>
            <span className="teacher-editor__meta-item">
              Modifiée le {formatDate(course.updated_at ?? course.created_at)}
            </span>
          </div>

          <Card className="teacher-editor__card">
            <div className="teacher-editor__card-head">
              <div>
                <span className="teacher-editor__eyebrow">Informations générales</span>
                <h2>Détails de la formation</h2>
              </div>
            </div>
            <div className="teacher-editor__form">
              <Input
                label="Titre de la formation"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex. Introduction à React"
              />
              <Textarea
                label="Description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Décrivez le contenu et les objectifs de la formation…"
              />
              <Select
                label="Niveau"
                options={LEVEL_OPTIONS}
                value={level}
                onChange={(event) =>
                  setLevel(event.target.value as CourseLevel)
                }
              />
              <Textarea
                label="Technologies enseignées"
                hint="Une technologie par ligne (ex. HTML, CSS, JavaScript, React…)."
                value={technologies}
                onChange={(event) => setTechnologies(event.target.value)}
                placeholder={'HTML\nCSS\nJavaScript'}
              />
              <Textarea
                label="Objectifs pédagogiques"
                hint="Un objectif par ligne."
                value={objectives}
                onChange={(event) => setObjectives(event.target.value)}
                placeholder={'Maîtriser les bases du web.\nConstruire une interface moderne.'}
              />
              <Textarea
                label="Compétences attendues"
                hint="Une compétence par ligne."
                value={skills}
                onChange={(event) => setSkills(event.target.value)}
                placeholder={'Intégrer une maquette responsive.\nUtiliser React au quotidien.'}
              />
              <Textarea
                label="Prérequis"
                hint="Un prérequis par ligne."
                value={prerequisites}
                onChange={(event) => setPrerequisites(event.target.value)}
                placeholder={'Bases de JavaScript.\nSavoir utiliser un terminal.'}
              />
              <Input
                label="Image du cours (SVG ou URL)"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://…/image.svg"
              />
              <div className="teacher-editor__field">
                <label className="teacher-editor__label" htmlFor="course-image-file">
                  Importer une image SVG classique
                </label>
                <input
                  id="course-image-file"
                  type="file"
                  accept="image/svg+xml,.svg,image/*"
                  onChange={(event) => handleImageFile(event.target.files?.[0])}
                />
                {imageUrl && (
                  <img
                    className="teacher-editor__image-preview"
                    src={imageUrl}
                    alt="Aperçu de l’image du cours"
                  />
                )}
              </div>
              <div className="teacher-editor__form-actions">
                <Button
                  icon={<Pencil size={16} />}
                  loading={savingCourse}
                  onClick={() => void handleSaveCourse()}
                >
                  Enregistrer
                </Button>
              </div>
            </div>
          </Card>

          <section className="teacher-editor__modules">
            <div className="teacher-editor__section-head">
              <div>
                <span className="teacher-editor__eyebrow">Programme</span>
                <h2>Modules et leçons</h2>
              </div>
              <Button
                variant="secondary"
                icon={<Plus size={16} />}
                onClick={() => {
                  setModuleModal({ mode: 'create', title: '', description: '' })
                  setModuleError('')
                }}
              >
                Ajouter un module
              </Button>
            </div>

            {modules.length === 0 ? (
              <Card className="teacher-editor__state">
                <EmptyState
                  icon={<Layers size={30} />}
                  title="Aucun module"
                  description="Structurez votre formation en ajoutant un premier module, puis des leçons."
                  action={
                    <Button
                      icon={<Plus size={16} />}
                      onClick={() => {
                        setModuleModal({ mode: 'create', title: '', description: '' })
                        setModuleError('')
                      }}
                    >
                      Ajouter un module
                    </Button>
                  }
                />
              </Card>
            ) : (
              <div className="teacher-editor__module-list">
                {modules.map((module, moduleIndex) => {
                  const moduleLessons = [...(module?.lessons ?? [])].sort(
                    (a, b) => (a?.position ?? 0) - (b?.position ?? 0),
                  )

                  return (
                    <Card key={module?.id} className="teacher-editor__module">
                      <div className="teacher-editor__module-head">
                        <div className="teacher-editor__module-title">
                          <span className="teacher-editor__module-index">
                            {moduleIndex + 1}
                          </span>
                          <div>
                            <h3>{module?.title ?? 'Module sans titre'}</h3>
                            {module?.description?.trim() ? (
                              <small className="teacher-editor__module-description">{module.description}</small>
                            ) : null}
                            <span>
                              {moduleLessons.length} leçon
                              {moduleLessons.length > 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                        <div className="table__actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Renommer le module"
                            aria-label={`Renommer ${module?.title ?? 'le module'}`}
                            onClick={() => {
                              setModuleModal({
                                mode: 'edit',
                                moduleId: module?.id,
                                title: module?.title ?? '',
                                description: module?.description ?? '',
                              })
                              setModuleError('')
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Supprimer le module"
                            aria-label={`Supprimer ${module?.title ?? 'le module'}`}
                            disabled={busy}
                            onClick={() =>
                              setConfirm({
                                kind: 'module',
                                id: module?.id,
                                label: module?.title ?? 'ce module',
                              })
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Ajouter un exercice dans ce module"
                            aria-label={`Ajouter un exercice dans ${module?.title ?? 'ce module'}`}
                            onClick={() =>
                              setModuleExercise({
                                moduleId: module?.id ?? '',
                                lessons: moduleLessons.map((l) => ({ id: l?.id ?? '', title: l?.title ?? 'Sans titre' })),
                              })
                            }
                          >
                            <Code2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="teacher-editor__lessons">
                        {moduleExercise?.moduleId === module?.id ? (
                          <ExerciseEditor
                            lessons={moduleExercise.lessons}
                            onSaved={async () => { setModuleExercise(null); await refreshCourse() }}
                            onCancel={() => setModuleExercise(null)}
                          />
                        ) : null}
                        {moduleLessons.length === 0 ? (
                          <p className="teacher-editor__no-lesson">
                            Aucune leçon dans ce module pour le moment.
                          </p>
                        ) : (
                          moduleLessons.map((lesson, lessonIndex) => (
                            <div key={lesson?.id} className="teacher-editor__lesson teacher-editor__lesson--stacked">
                              <div className="teacher-editor__lesson-row">
                              <span className="teacher-editor__lesson-icon" aria-hidden="true">
                                <FileText size={16} />
                              </span>
                              <span className="teacher-editor__lesson-title">
                                <strong>
                                  {lessonIndex + 1}. {lesson?.title ?? 'Sans titre'}
                                </strong>
                                {lesson?.content?.trim() && (
                                  <small>{lesson.content}</small>
                                )}
                              </span>
                              <div className="table__actions">
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Modifier la leçon"
                                  aria-label={`Modifier ${lesson?.title ?? 'la leçon'}`}
                                  onClick={() => {
                                    setLessonModal({
                                      moduleId: module?.id ?? '',
                                      lessonId: lesson?.id,
                                      title: lesson?.title ?? '',
                                      content: lesson?.content ?? '',
                                      position: String(lesson?.position ?? ''),
                                    })
                                    setLessonError('')
                                  }}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn icon-btn--danger"
                                  title="Supprimer la leçon"
                                  aria-label={`Supprimer ${lesson?.title ?? 'la leçon'}`}
                                  disabled={busy}
                                  onClick={() =>
                                    setConfirm({
                                      kind: 'lesson',
                                      id: lesson?.id,
                                      moduleId: module?.id,
                                      label: lesson?.title ?? 'cette leçon',
                                    })
                                  }
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                              </div>

                              <div className="teacher-editor__lesson-exercises">
                                {(lesson?.exercises ?? []).length > 0 ? (
                                  <ul className="teacher-editor__exercise-list">
                                    {(lesson?.exercises ?? []).map((ex) => (
                                      <li key={ex.id}>
                                        <span><Code2 size={13} aria-hidden="true" /> {ex.title} <small>({ex.language})</small></span>
                                        <div className="table__actions">
                                          <button
                                            type="button"
                                            className="icon-btn"
                                            title="Modifier l'exercice"
                                            aria-label={`Modifier ${ex.title}`}
                                            onClick={() => setExerciseState({ lessonId: lesson?.id ?? '', exercise: ex })}
                                          >
                                            <Pencil size={14} />
                                          </button>
                                        </div>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                                {exerciseState?.lessonId === lesson?.id ? (
                                  <ExerciseEditor
                                    lessonId={lesson?.id ?? ''}
                                    exercise={exerciseState.exercise}
                                    onSaved={async () => { setExerciseState(null); await refreshCourse() }}
                                    onCancel={() => setExerciseState(null)}
                                  />
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<Plus size={14} />}
                                    onClick={() => setExerciseState({ lessonId: lesson?.id ?? '', exercise: null })}
                                  >
                                    Ajouter un exercice
                                  </Button>
                                )}
                              </div>

                              <div className="teacher-editor__lesson-exercises">
                                {(lesson?.quizzes ?? []).length > 0 ? (
                                  <ul className="teacher-editor__exercise-list">
                                    {(lesson?.quizzes ?? []).map((item) => (
                                      <li key={item.id}>
                                        <span>
                                          <ClipboardList size={13} aria-hidden="true" /> {item.title}{' '}
                                          <small>({item.is_published ? 'publié' : 'brouillon'})</small>
                                        </span>
                                        <div className="table__actions">
                                          <button
                                            type="button"
                                            className="icon-btn"
                                            title="Modifier le quiz"
                                            aria-label={`Modifier ${item.title}`}
                                            onClick={() => setQuizState({ lessonId: lesson?.id ?? '', quiz: item })}
                                          >
                                            <Pencil size={14} />
                                          </button>
                                        </div>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                                {quizState?.lessonId === lesson?.id ? (
                                  <QuizEditor
                                    lessonId={lesson?.id ?? ''}
                                    quiz={quizState.quiz}
                                    onSaved={async () => { setQuizState(null); await refreshCourse() }}
                                    onCancel={() => setQuizState(null)}
                                  />
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<Plus size={14} />}
                                    onClick={() => setQuizState({ lessonId: lesson?.id ?? '', quiz: null })}
                                  >
                                    Ajouter un quiz
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Plus size={15} />}
                          className="teacher-editor__add-lesson"
                          onClick={() => {
                            setLessonModal({
                              moduleId: module?.id ?? '',
                              title: '',
                              content: '',
                              position: String(moduleLessons.length + 1),
                            })
                            setLessonError('')
                          }}
                        >
                          Ajouter une leçon
                        </Button>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>

          <section className="teacher-editor__enrollments">
            <div className="teacher-editor__section-head">
              <div>
                <span className="teacher-editor__eyebrow">Apprenants</span>
                <h2>Inscrits à cette formation</h2>
              </div>
              <Button
                variant="secondary"
                icon={<UserPlus size={16} />}
                onClick={() => {
                  setLearnerId('')
                  setEnrollOpen(true)
                }}
              >
                Inscrire un apprenant
              </Button>
            </div>

            {enrollmentError ? (
              <Alert tone="error">{enrollmentError}</Alert>
            ) : enrollmentLoading ? (
              <Card className="teacher-editor__state">
                <Skeleton height={44} />
                <Skeleton height={44} />
                <Skeleton height={44} />
              </Card>
            ) : enrollments.length === 0 ? (
              <Card className="teacher-editor__state">
                <EmptyState
                  icon={<Users size={30} />}
                  title="Aucun inscrit"
                  description="Les apprenants qui rejoignent cette formation apparaîtront ici."
                />
              </Card>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Apprenant</th>
                      <th>Email</th>
                      <th>Inscrit le</th>
                      <th>Progression</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollments.map((item) => {
                      const completed = (item.lessonProgress ?? []).filter(
                        (progress) => progress.completed,
                      ).length
                      const total = course?.modules?.reduce(
                        (sum, module) =>
                          sum + (module?.lessons ?? []).length,
                        0,
                      ) ?? 0

                      return (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.learner?.name ?? 'Apprenant'}</strong>
                          </td>
                          <td className="text-muted">{item.learner?.email ?? '—'}</td>
                          <td className="text-muted">
                            {formatDate(item.createdAt)}
                          </td>
                          <td>
                            {total > 0 ? `${completed}/${total} leçons` : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              page={enrollmentPage}
              totalPages={enrollmentPagination?.total_pages ?? 0}
              total={enrollmentPagination?.total}
              perPage={enrollmentPagination?.per_page}
              onPageChange={setEnrollmentPage}
            />
          </section>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => void handleConfirm()}
        title={
          confirm?.kind === 'publish'
            ? 'Publier la formation'
            : confirm?.kind === 'archive'
              ? 'Archiver la formation'
              : confirm?.kind === 'module'
                ? 'Supprimer le module'
                : 'Supprimer la leçon'
        }
        message={confirmMessage}
        confirmLabel={
          confirm?.kind === 'publish'
            ? 'Publier'
            : confirm?.kind === 'archive'
              ? 'Archiver'
              : 'Supprimer'
        }
        danger={confirm?.kind === 'module' || confirm?.kind === 'lesson'}
        loading={busy}
      />

      <Modal
        open={Boolean(moduleModal)}
        onClose={() => setModuleModal(null)}
        title={moduleModal?.mode === 'edit' ? 'Renommer le module' : 'Ajouter un module'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModuleModal(null)} disabled={modalBusy}>
              Annuler
            </Button>
            <Button onClick={() => void handleModuleSubmit()} loading={modalBusy}>
              {moduleModal?.mode === 'edit' ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </>
        }
      >
        <div className="teacher-editor__modal-form">
          <Input
            label="Titre du module"
            placeholder="Ex. Les bases du langage"
            value={moduleModal?.title ?? ''}
            onChange={(event) => {
              setModuleModal((current) =>
                current ? { ...current, title: event.target.value } : current,
              )
              setModuleError('')
            }}
          />
          <Textarea
            label="Description du module"
            placeholder="Objectif du chapitre, compétences visées…"
            value={moduleModal?.description ?? ''}
            onChange={(event) => {
              setModuleModal((current) =>
                current ? { ...current, description: event.target.value } : current,
              )
              setModuleError('')
            }}
          />
          {moduleError && <Alert tone="error">{moduleError}</Alert>}
        </div>
      </Modal>

      <Modal
        open={Boolean(lessonModal)}
        onClose={() => setLessonModal(null)}
        title={lessonModal?.lessonId ? 'Modifier la leçon' : 'Ajouter une leçon'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setLessonModal(null)} disabled={modalBusy}>
              Annuler
            </Button>
            <Button onClick={() => void handleLessonSubmit()} loading={modalBusy}>
              {lessonModal?.lessonId ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </>
        }
      >
        <div className="teacher-editor__modal-form">
          <Input
            label="Titre de la leçon"
            placeholder="Ex. Introduction et installation"
            value={lessonModal?.title ?? ''}
            onChange={(event) => {
              setLessonModal((current) =>
                current ? { ...current, title: event.target.value } : current,
              )
              setLessonError('')
            }}
          />
          <Textarea
            label="Contenu"
            placeholder="Décrivez le contenu de cette leçon…"
            value={lessonModal?.content ?? ''}
            onChange={(event) =>
              setLessonModal((current) =>
                current ? { ...current, content: event.target.value } : current,
              )
            }
          />
          <Input
            label="Position"
            type="number"
            min={1}
            value={lessonModal?.position ?? ''}
            onChange={(event) =>
              setLessonModal((current) =>
                current ? { ...current, position: event.target.value } : current,
              )
            }
          />
          {lessonError && <Alert tone="error">{lessonError}</Alert>}
        </div>
      </Modal>

      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Inscrire un apprenant"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEnrollOpen(false)} disabled={enrolling}>
              Annuler
            </Button>
            <Button onClick={() => void handleEnrollLearner()} loading={enrolling}>
              Inscrire
            </Button>
          </>
        }
      >
        <div className="teacher-editor__modal-form">
          <Alert tone="info">
            Renseignez l’identifiant UUID d’un compte ayant le rôle apprenant.
          </Alert>
          <Input
            label="Identifiant de l’apprenant"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            value={learnerId}
            onChange={(event) => setLearnerId(event.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}
