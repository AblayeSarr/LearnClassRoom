import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  BookOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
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
  Segmented,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../hooks/useToast'
import type { Pagination as PaginationData } from '../../entities/api'
import type { Course, CourseLevel, CourseStatus } from '../../entities/course'
import { toErrorMessage } from '../../services/apiClient'
import {
  archiveCourse,
  createCourse,
  deleteCourse,
  getManagedCourses,
  publishCourse,
} from '../../services/course.service'
import './CourseManage.css'

type StatusFilter = CourseStatus | 'all'
type ActionKind = 'publish' | 'archive' | 'delete'

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Tous' },
  { value: 'published', label: 'Publiés' },
  { value: 'draft', label: 'Brouillons' },
  { value: 'archived', label: 'Archivés' },
]

const LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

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

function fromLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function CourseManage() {
  const { user } = useAuth()
  const toast = useToast()
  const [courses, setCourses] = useState<Course[]>([])
  const [pagination, setPagination] = useState<PaginationData | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const debouncedSearch = useDebouncedValue(search, 350)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<{
    course: Course
    kind: ActionKind
  } | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState<{
    title: string
    description: string
    level: CourseLevel
    technologies: string
  }>({ title: '', description: '', level: 'beginner', technologies: '' })

  const basePath = user?.role === 'admin' ? '/admin' : '/teacher'

  function reload() {
    setLoading(true)
    setError('')
    setReloadKey((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    getManagedCourses(
      {
        page,
        perPage: 10,
        search: debouncedSearch.trim() || undefined,
        status: status === 'all' ? undefined : status,
      },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return
        setCourses(data?.courses ?? [])
        setPagination(data?.pagination ?? null)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [page, debouncedSearch, status, reloadKey])

  async function handleConfirm() {
    if (!confirm) return

    const { course, kind } = confirm
    setBusy(true)

    try {
      if (kind === 'publish') {
        await publishCourse(course.id)
        toast.success('Formation publiée avec succès.')
      } else if (kind === 'archive') {
        await archiveCourse(course.id)
        toast.success('Formation archivée.')
      } else {
        await deleteCourse(course.id)
        toast.success('Formation supprimée.')
      }
      setConfirm(null)
      reload()
    } catch (cause: unknown) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleCreate() {
    if (!form.title.trim()) {
      setFormError('Le titre de la formation est obligatoire.')
      return
    }

    setCreating(true)
    setFormError('')

    try {
      const technologyList = fromLines(form.technologies)

      await createCourse({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        level: form.level,
        technologies:
          technologyList.length > 0 ? technologyList : undefined,
      })
      toast.success('Formation créée avec succès.')
      setCreateOpen(false)
      setForm({
        title: '',
        description: '',
        level: 'beginner',
        technologies: '',
      })
      setPage(1)
      reload()
    } catch (cause: unknown) {
      setFormError(toErrorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  const confirmMessage = confirm
    ? confirm.kind === 'publish'
      ? `Publier « ${confirm.course.title} » ? La formation deviendra visible par les apprenants.`
      : confirm.kind === 'archive'
        ? `Archiver « ${confirm.course.title} » ? La formation sera retirée du catalogue.`
        : `Supprimer définitivement « ${confirm.course.title} » ? Cette action est irréversible.`
    : ''

  return (
    <div className="teacher-manage">
      <PageHeader
        eyebrow={user?.role === 'admin' ? 'Administration' : 'Espace enseignant'}
        title="Gestion des formations"
        description="Créez, publiez et organisez l'ensemble de vos formations."
        backTo="/dashboard"
        backLabel="Retour"
        actions={
          <Button icon={<Plus size={17} />} onClick={() => setCreateOpen(true)}>
            Nouvelle formation
          </Button>
        }
      />

      <div className="toolbar teacher-manage__toolbar">
        <div className="search-bar teacher-manage__search">
          <span className="search-bar__icon" aria-hidden="true">
            <Search size={17} />
          </span>
          <Input
            type="search"
            placeholder="Rechercher une formation…"
            aria-label="Rechercher une formation"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <Segmented
          label="Filtrer par statut"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        />
      </div>

      {loading ? (
        <Card className="teacher-manage__loading">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Formation</th>
                  <th>Niveau</th>
                  <th>Statut</th>
                  <th>Créée le</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3, 4].map((index) => (
                  <tr key={index}>
                    <td>
                      <div className="teacher-manage__skeleton-cell">
                        <Skeleton width="55%" height={16} />
                        <Skeleton width="75%" height={12} />
                      </div>
                    </td>
                    <td><Skeleton width={80} height={14} /></td>
                    <td><Skeleton width={76} height={24} /></td>
                    <td><Skeleton width={100} height={14} /></td>
                    <td><Skeleton width={110} height={32} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : error ? (
        <Card className="teacher-manage__state">
          <Alert tone="error" title="Impossible de charger les formations">
            {error}
          </Alert>
          <Button variant="outline" icon={<RotateCcw size={16} />} onClick={reload}>
            Réessayer
          </Button>
        </Card>
      ) : courses.length === 0 ? (
        <Card className="teacher-manage__state">
          <EmptyState
            icon={<BookOpen size={30} />}
            title={search || status !== 'all' ? 'Aucun résultat' : 'Aucune formation'}
            description={
              search || status !== 'all'
                ? 'Modifiez votre recherche ou votre filtre pour afficher des formations.'
                : 'Commencez par créer votre première formation.'
            }
            action={
              search || status !== 'all' ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatus('all')
                    setPage(1)
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              ) : (
                <Button icon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
                  Nouvelle formation
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Card className="teacher-manage__panel">
          <div className="table-wrapper teacher-manage__table-wrapper">
            <table className="table teacher-manage__table">
              <thead>
                <tr>
                  <th>Formation</th>
                  <th>Niveau</th>
                  <th>Statut</th>
                  <th>Créée le</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const meta = statusMeta(course?.status)

                  return (
                    <tr key={course?.id}>
                      <td>
                        <div className="teacher-manage__course">
                          <span className="teacher-manage__course-icon" aria-hidden="true">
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
                      <td className="teacher-manage__level">{course?.level ?? '—'}</td>
                      <td>
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="teacher-manage__date">
                        {formatDate(course?.created_at)}
                      </td>
                      <td>
                        <div className="table__actions teacher-manage__actions">
                          <Link
                            to={`${basePath}/courses/${course?.id}/edit`}
                            className="icon-btn"
                            title="Modifier la formation"
                            aria-label={`Modifier ${course?.title ?? 'la formation'}`}
                          >
                            <Pencil size={16} />
                          </Link>
                          {course?.status !== 'published' && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Publier la formation"
                              aria-label={`Publier ${course?.title ?? 'la formation'}`}
                              disabled={busy}
                              onClick={() =>
                                setConfirm({ course, kind: 'publish' })
                              }
                            >
                              <Send size={16} />
                            </button>
                          )}
                          {course?.status !== 'archived' && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Archiver la formation"
                              aria-label={`Archiver ${course?.title ?? 'la formation'}`}
                              disabled={busy}
                              onClick={() =>
                                setConfirm({ course, kind: 'archive' })
                              }
                            >
                              <Archive size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Supprimer la formation"
                            aria-label={`Supprimer ${course?.title ?? 'la formation'}`}
                            disabled={busy}
                            onClick={() => setConfirm({ course, kind: 'delete' })}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={pagination?.total_pages ?? 1}
            total={pagination?.total}
            perPage={pagination?.per_page}
            onPageChange={setPage}
          />
        </Card>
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
              : 'Supprimer la formation'
        }
        message={confirmMessage}
        confirmLabel={
          confirm?.kind === 'publish'
            ? 'Publier'
            : confirm?.kind === 'archive'
              ? 'Archiver'
              : 'Supprimer'
        }
        danger={confirm?.kind === 'delete'}
        loading={busy}
      />

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false)
          setFormError('')
        }}
        title="Nouvelle formation"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setCreateOpen(false)
                setFormError('')
              }}
              disabled={creating}
            >
              Annuler
            </Button>
            <Button onClick={() => void handleCreate()} loading={creating}>
              Créer la formation
            </Button>
          </>
        }
      >
        <div className="teacher-manage__form">
          <Input
            label="Titre"
            placeholder="Ex. Introduction à React"
            value={form.title}
            onChange={(event) => {
              setForm((current) => ({ ...current, title: event.target.value }))
              setFormError('')
            }}
          />
          <Textarea
            label="Description"
            placeholder="Présentez brièvement cette formation…"
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
          />
          <Select
            label="Niveau"
            options={LEVEL_OPTIONS}
            value={form.level}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                level: event.target.value as CourseLevel,
              }))
            }
          />
          <Textarea
            label="Technologies"
            hint="Une technologie par ligne (ex. React, Node.js…). Le parcours est détecté automatiquement à partir de ces informations."
            value={form.technologies}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                technologies: event.target.value,
              }))
            }
            placeholder={'React\nTypeScript\nNode.js'}
          />
          {formError && (
            <Alert tone="error" title="Création impossible">
              {formError}
            </Alert>
          )}
        </div>
      </Modal>
    </div>
  )
}
