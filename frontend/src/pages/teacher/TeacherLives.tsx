import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  History,
  Link2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Square,
  Users,
  X,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
} from '../../components/ui'
import type { Course } from '../../entities/course'
import type {
  Live,
  LiveAccessMode,
  LiveParticipant,
} from '../../entities/live'
import { useToast } from '../../hooks/useToast'
import { toErrorMessage } from '../../services/apiClient'
import { getManagedCourses } from '../../services/course.service'
import {
  admitParticipant,
  createLive,
  endLive,
  getTeacherLives,
  getTeacherToken,
  listWaitingParticipants,
  rejectParticipant,
  startLive,
} from '../../services/live.service'
import {
  publicLiveUrl,
  saveToken,
} from '../../services/liveSession'
import {
  accessModeMeta,
  formatLiveDate,
  formatLiveDuration,
  liveStatusMeta,
} from '../../utils/liveMeta'
import './TeacherLives.css'

const PAGE_SIZE = 6

const ACCESS_OPTIONS: Array<{ value: LiveAccessMode; label: string }> = [
  { value: 'enrolled_only', label: 'Accès direct aux apprenants inscrits' },
  { value: 'public', label: 'Lien public direct (sans attente)' },
  {
    value: 'public_waiting_room',
    label: 'Lien public avec salle d’attente',
  },
]

function participantName(participant: LiveParticipant): string {
  return (
    participant.guest_name ??
    participant.guest_email ??
    'Invité'
  )
}

function toLocalDateTimeValue(date: Date): string {
  const part = (value: number) => String(value).padStart(2, '0')

  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}T${part(date.getHours())}:${part(date.getMinutes())}`
}

function defaultScheduleValue(): string {
  const date = new Date()
  date.setMinutes(0, 0, 0)
  date.setHours(date.getHours() + 1)
  return toLocalDateTimeValue(date)
}

export function TeacherLives() {
  const navigate = useNavigate()
  const toast = useToast()

  const [lives, setLives] = useState<Live[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState<{
    title: string
    courseId: string
    accessMode: LiveAccessMode
    scheduledAt: string
    duration: string
  }>({
    title: '',
    courseId: '',
    accessMode: 'enrolled_only',
    scheduledAt: '',
    duration: '60',
  })

  const [busyId, setBusyId] = useState<string | null>(null)
  const [endingId, setEndingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const [waitingLive, setWaitingLive] = useState<Live | null>(null)
  const [participants, setParticipants] = useState<LiveParticipant[]>([])
  const [participantsLoading, setParticipantsLoading] = useState(false)
  const [participantsError, setParticipantsError] = useState('')
  const [participantsRefresh, setParticipantsRefresh] = useState(0)
  const [participantBusy, setParticipantBusy] = useState<string | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    const [liveList, courseList] = await Promise.all([
      getTeacherLives(signal),
      getManagedCourses({ page: 1, perPage: 100 }, signal),
    ])

    return { liveList, courses: courseList.courses ?? [] }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    load(controller.signal)
      .then(({ liveList, courses: courseList }) => {
        if (controller.signal.aborted) return
        setLives(liveList ?? [])
        setCourses(courseList)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [load, reloadKey])

  const courseOptions = useMemo(
    () =>
      courses.map((course) => ({
        value: course.id,
        label: course.title,
      })),
    [courses],
  )

  const totalPages = Math.max(1, Math.ceil(lives.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = lives.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const waitingLiveId = waitingLive?.id

  useEffect(() => {
    if (!waitingLiveId) return

    let active = true
    const controller = new AbortController()

    async function fetchParticipants(showLoader: boolean) {
      if (showLoader) setParticipantsLoading(true)

      try {
        const data = await listWaitingParticipants(
          waitingLiveId!,
          controller.signal,
        )

        if (!active) return
        setParticipants(data ?? [])
        setParticipantsError('')
      } catch (cause) {
        if (active && !controller.signal.aborted) {
          setParticipantsError(toErrorMessage(cause))
        }
      } finally {
        if (active && showLoader) setParticipantsLoading(false)
      }
    }

    void fetchParticipants(true)

    const interval = window.setInterval(() => {
      void fetchParticipants(false)
    }, 4000)

    return () => {
      active = false
      controller.abort()
      window.clearInterval(interval)
    }
  }, [waitingLiveId, participantsRefresh])

  function openCreate() {
    setForm({
      title: '',
      courseId: courses[0]?.id ?? '',
      accessMode: 'enrolled_only',
      scheduledAt: defaultScheduleValue(),
      duration: '60',
    })
    setFormError('')
    setCreateOpen(true)
  }

  async function handleCreate() {
    if (!form.title.trim()) {
      setFormError('Le titre du live est obligatoire.')
      return
    }

    if (!form.courseId) {
      setFormError('Sélectionnez la formation associée au live.')
      return
    }

    const scheduledAt = new Date(form.scheduledAt)
    if (!form.scheduledAt || Number.isNaN(scheduledAt.getTime())) {
      setFormError('Indiquez la date et l’heure prévues pour le live.')
      return
    }

    const duration = Number(form.duration)
    if (!Number.isInteger(duration) || duration < 5 || duration > 480) {
      setFormError('La durée doit être comprise entre 5 minutes et 8 heures.')
      return
    }

    setCreating(true)
    setFormError('')

    try {
      const created = await createLive({
        title: form.title.trim(),
        courseId: form.courseId,
        accessMode: form.accessMode,
        scheduledAt: scheduledAt.toISOString(),
        duration,
      })

      setLives((current) => [created, ...current])
      setCreateOpen(false)
      toast.success('Le live a été programmé.')
    } catch (cause) {
      setFormError(toErrorMessage(cause))
    } finally {
      setCreating(false)
    }
  }

  async function handleJoin(live: Live) {
    setBusyId(live.id)

    try {
      const started =
        live.status === 'live' ? live : await startLive(live.id)

      setLives((current) =>
        current.map((item) =>
          item.id === started.id ? { ...item, ...started } : item,
        ),
      )

      const token = await getTeacherToken(started.id)
      saveToken(started.slug, token)
      navigate(
        `/live/${started.slug}/room?manage=1&liveId=${started.id}`,
      )
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  async function handleEnd(live: Live) {
    const confirmed = window.confirm(
      'Terminer ce live ? Les participants seront déconnectés.',
    )

    if (!confirmed) return

    setEndingId(live.id)

    try {
      const ended = await endLive(live.id)
      setLives((current) =>
        current.map((item) =>
          item.id === ended.id ? { ...item, ...ended } : item,
        ),
      )
      toast.success('Le live est terminé.')
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setEndingId(null)
    }
  }

  async function copyLink(live: Live) {
    try {
      await navigator.clipboard.writeText(publicLiveUrl(live.slug))
      toast.success('Lien public copié.')
    } catch {
      toast.error('Impossible de copier le lien.')
    }
  }

  async function handleAdmit(participant: LiveParticipant) {
    if (!waitingLive) return

    setParticipantBusy(participant.id)

    try {
      await admitParticipant(waitingLive.id, participant.id)
      toast.success(`${participantName(participant)} a été accepté.`)
      setParticipantsRefresh((value) => value + 1)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setParticipantBusy(null)
    }
  }

  async function handleReject(participant: LiveParticipant) {
    if (!waitingLive) return

    setParticipantBusy(participant.id)

    try {
      await rejectParticipant(waitingLive.id, participant.id)
      toast.info(`${participantName(participant)} a été refusé.`)
      setParticipantsRefresh((value) => value + 1)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setParticipantBusy(null)
    }
  }

  return (
    <div className="teacher-lives">
      <PageHeader
        eyebrow="Enseignement"
        title="Lives"
        description="Créez et animez vos sessions en direct. Seul l’enseignant peut démarrer un live."
        actions={
          <>
            <Link to="/teacher/lives/ended" className="btn btn--outline">
              <History size={16} /> Lives terminés
            </Link>
            <Button
              icon={<Plus size={16} />}
              onClick={openCreate}
              disabled={courses.length === 0}
            >
              Nouveau live
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="teacher-lives__grid">
          {[0, 1, 2].map((index) => (
            <Card key={index} className="teacher-lives__skeleton">
              <Skeleton width={48} height={48} circle />
              <Skeleton width="70%" height={20} />
              <Skeleton width="50%" height={14} />
              <Skeleton height={38} />
              <Skeleton width="60%" height={34} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="teacher-lives__state">
          <Alert tone="error" title="Impossible de charger vos lives">
            {error}
          </Alert>
          <Button
            variant="outline"
            icon={<RotateCcw size={16} />}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Réessayer
          </Button>
        </Card>
      ) : lives.length === 0 ? (
        <Card className="teacher-lives__state">
          <EmptyState
            icon={<Radio size={30} />}
            title="Aucun live pour le moment"
            description={
              courses.length === 0
                ? 'Créez d’abord une formation pour pouvoir lancer un live.'
                : 'Programmez votre première session en direct pour vos apprenants.'
            }
            action={
              courses.length === 0 ? (
                <Link to="/teacher/courses" className="btn btn--outline">
                  <BookOpen size={16} /> Créer une formation
                </Link>
              ) : (
                <Button icon={<Plus size={16} />} onClick={openCreate}>
                  Nouveau live
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <div className="teacher-lives__grid">
            {paginated.map((live) => {
            const statusMeta = liveStatusMeta(live.status)
            const modeMeta = accessModeMeta(live.access_mode)
            const isPublic = live.access_mode !== 'enrolled_only'
            const canJoin = live.status !== 'ended'

            return (
              <Card key={live.id} className="teacher-live-card" hover>
                <div className="teacher-live-card__top">
                  <span
                    className={`teacher-live-card__icon teacher-live-card__icon--${live.status}`}
                    aria-hidden="true"
                  >
                    {live.status === 'live' ? (
                      <Radio size={22} />
                    ) : (
                      <BookOpen size={22} />
                    )}
                  </span>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <h2 className="teacher-live-card__title">{live.title}</h2>

                <div className="teacher-live-card__course">
                  <BookOpen size={14} />
                  {live.course?.title ?? 'Formation'}
                </div>

                <div className="teacher-live-card__meta">
                  <span>
                    <Users size={14} /> {modeMeta.short}
                  </span>
                  <span>
                    <Clock3 size={14} />
                    {live.status === 'live'
                      ? `Démarré à ${formatLiveDate(live.started_at)}`
                      : `Prévu le ${formatLiveDate(live.scheduled_at)}`}
                  </span>
                  <span>
                    <Clock3 size={14} /> Durée prévue : {formatLiveDuration(live.duration)}
                  </span>
                </div>

                {isPublic && (
                  <div className="teacher-live-card__link">
                    <Link2 size={15} />
                    <span title={publicLiveUrl(live.slug)}>
                      {publicLiveUrl(live.slug)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Copier le lien public"
                      aria-label="Copier le lien public"
                      onClick={() => void copyLink(live)}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                )}

                <div className="teacher-live-card__actions">
                  <Button
                    size="sm"
                    variant={live.status === 'live' ? 'outline' : 'primary'}
                    icon={<Play size={15} />}
                    loading={busyId === live.id}
                    disabled={!canJoin || busyId !== null}
                    onClick={() => void handleJoin(live)}
                  >
                    {live.status === 'live' ? 'Rejoindre' : 'Démarrer'}
                  </Button>

                  {live.status === 'live' && (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Square size={14} />}
                      loading={endingId === live.id}
                      disabled={endingId !== null || busyId !== null}
                      onClick={() => void handleEnd(live)}
                    >
                      Terminer
                    </Button>
                  )}

                  {live.access_mode === 'public_waiting_room' &&
                    live.status !== 'ended' && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Users size={15} />}
                        onClick={() => setWaitingLive(live)}
                      >
                        Salle d’attente
                      </Button>
                    )}

                  {isPublic && (
                    <Link
                      to={`/live/${live.slug}`}
                      className="icon-btn"
                      title="Ouvrir la page publique"
                      aria-label="Ouvrir la page publique"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={15} />
                    </Link>
                  )}
                </div>
              </Card>
              )
            })}
          </div>
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            total={lives.length}
            perPage={PAGE_SIZE}
            showWhenSinglePage
          />
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => {
          if (!creating) setCreateOpen(false)
        }}
        title="Nouveau live"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Annuler
            </Button>
            <Button onClick={() => void handleCreate()} loading={creating}>
              Créer le live
            </Button>
          </>
        }
      >
        <div className="teacher-lives__form">
          <Input
            label="Titre du live"
            placeholder="Ex. Atelier React en direct"
            value={form.title}
            onChange={(event) => {
              setForm((current) => ({ ...current, title: event.target.value }))
              setFormError('')
            }}
          />

          <Select
            label="Formation"
            options={courseOptions}
            placeholder="Sélectionner une formation"
            value={form.courseId}
            onChange={(event) =>
              setForm((current) => ({ ...current, courseId: event.target.value }))
            }
          />

          <Select
            label="Mode d’accès"
            options={ACCESS_OPTIONS}
            value={form.accessMode}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                accessMode: event.target.value as LiveAccessMode,
              }))
            }
          />

          <Input
            label="Date et heure du live"
            type="datetime-local"
            min={toLocalDateTimeValue(new Date())}
            value={form.scheduledAt}
            onChange={(event) => {
              setForm((current) => ({ ...current, scheduledAt: event.target.value }))
              setFormError('')
            }}
          />

          <Input
            label="Durée prévue (en minutes)"
            type="number"
            min="5"
            max="480"
            step="5"
            hint="Entre 5 minutes et 8 heures."
            value={form.duration}
            onChange={(event) => {
              setForm((current) => ({ ...current, duration: event.target.value }))
              setFormError('')
            }}
          />

          <Alert tone="info" title="Mode d’accès choisi">
            {accessModeMeta(form.accessMode).description}
          </Alert>

          {formError && (
            <Alert tone="error" title="Création impossible">
              {formError}
            </Alert>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(waitingLive)}
        onClose={() => setWaitingLive(null)}
        title={
          waitingLive
            ? `Salle d’attente — ${waitingLive.title}`
            : 'Salle d’attente'
        }
        size="lg"
      >
        <div className="teacher-lives__waiting">
          <div className="teacher-lives__waiting-head">
            <p>
              Validez les demandes pour laisser entrer les invités. La liste se
              rafraîchit automatiquement.
            </p>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={15} />}
              onClick={() => setParticipantsRefresh((value) => value + 1)}
            >
              Rafraîchir
            </Button>
          </div>

          {participantsError && (
            <Alert tone="error" title="Impossible de charger les demandes">
              {participantsError}
            </Alert>
          )}

          {participantsLoading ? (
            <div className="teacher-lives__waiting-list">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} height={64} />
              ))}
            </div>
          ) : participants.length === 0 ? (
            <EmptyState
              icon={<Users size={28} />}
              title="Aucune demande en attente"
              description="Les nouvelles demandes apparaîtront ici automatiquement."
            />
          ) : (
            <ul className="teacher-lives__waiting-list">
              {participants.map((participant) => (
                <li key={participant.id} className="teacher-waiting-item">
                  <span className="teacher-waiting-item__avatar" aria-hidden="true">
                    {participantName(participant).slice(0, 1).toUpperCase()}
                  </span>
                  <span className="teacher-waiting-item__identity">
                    <strong>{participantName(participant)}</strong>
                    <small>{participant.guest_email ?? 'Invité'}</small>
                  </span>
                  <div className="teacher-waiting-item__actions">
                    <Button
                      size="sm"
                      variant="success"
                      icon={<Check size={15} />}
                      loading={participantBusy === participant.id}
                      disabled={participantBusy !== null}
                      onClick={() => void handleAdmit(participant)}
                    >
                      Accepter
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<X size={15} />}
                      disabled={participantBusy !== null}
                      onClick={() => void handleReject(participant)}
                    >
                      Refuser
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </div>
  )
}
