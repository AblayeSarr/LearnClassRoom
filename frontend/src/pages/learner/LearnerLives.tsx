import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Clock3,
  ExternalLink,
  History,
  Link2,
  Play,
  Radio,
  RotateCcw,
  Users,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  Segmented,
  Skeleton,
} from '../../components/ui'
import type { Live, LiveStatus } from '../../entities/live'
import { useToast } from '../../hooks/useToast'
import { toErrorMessage } from '../../services/apiClient'
import {
  getLearnerLives,
  joinAsLearner,
} from '../../services/live.service'
import { saveTicket } from '../../services/liveSession'
import {
  accessModeMeta,
  formatLiveDate,
  formatLiveDuration,
  liveStatusMeta,
} from '../../utils/liveMeta'
import './LearnerLives.css'

type LiveFilter = 'all' | LiveStatus

const PAGE_SIZE = 6

const FILTERS: Array<{ value: LiveFilter; label: string }> = [
  { value: 'all', label: 'Tous' },
  { value: 'live', label: 'En direct' },
  { value: 'scheduled', label: 'À venir' },
  { value: 'ended', label: 'Terminés' },
]

export function LearnerLives() {
  const navigate = useNavigate()
  const toast = useToast()

  const [lives, setLives] = useState<Live[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<LiveFilter>('all')
  const [page, setPage] = useState(1)
  const [joiningId, setJoiningId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    getLearnerLives(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setLives(data ?? [])
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const visible = useMemo(
    () =>
      lives.filter((live) =>
        filter === 'all' ? true : live.status === filter,
      ),
    [lives, filter],
  )

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function changeFilter(next: LiveFilter) {
    setFilter(next)
    setPage(1)
  }

  async function handleJoin(live: Live) {
    setJoiningId(live.id)

    try {
      const result = await joinAsLearner(live.id)

      if (!result.ticket) {
        toast.error('Aucun billet d’accès reçu.')
        return
      }

      saveTicket(live.slug, result.ticket)
      navigate(`/live/${live.slug}/room`)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setJoiningId(null)
    }
  }

  return (
    <div className="learner-lives">
      <PageHeader
        eyebrow="Mon parcours"
        title="Lives de mes cours"
        description="Retrouvez les sessions en direct des formations auxquelles vous êtes inscrit."
        actions={
          <>
            <Link to="/learner/lives/ended" className="btn btn--outline">
              <History size={16} /> Lives terminés
            </Link>
            <Link to="/my-courses" className="btn btn--outline">
              <BookOpen size={16} /> Mes cours
            </Link>
          </>
        }
      />

      {!loading && !error && lives.length > 0 && (
        <div className="toolbar learner-lives__toolbar">
          <Segmented
            label="Filtrer les lives"
            options={FILTERS}
            value={filter}
            onChange={changeFilter}
          />
          <span className="learner-lives__count">
            {visible.length} live{visible.length > 1 ? 's' : ''} affiché
            {visible.length > 1 ? 's' : ''}
          </span>
        </div>
      )}

      {loading ? (
        <div className="learner-lives__grid">
          {[0, 1, 2].map((index) => (
            <Card key={index} className="learner-lives__skeleton">
              <Skeleton width={48} height={48} circle />
              <Skeleton width="70%" height={20} />
              <Skeleton width="50%" height={14} />
              <Skeleton height={38} />
              <Skeleton width="55%" height={34} />
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="learner-lives__state">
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
        <Card className="learner-lives__state">
          <EmptyState
            icon={<Radio size={30} />}
            title="Aucun live disponible"
            description="Les enseignants de vos cours n’ont pas encore programmé de session en direct."
            action={
              <Link to="/courses" className="btn btn--outline">
                Explorer le catalogue
              </Link>
            }
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card className="learner-lives__state">
          <EmptyState
            icon={<Radio size={30} />}
            title="Aucun live pour ce filtre"
            description="Essayez un autre filtre pour afficher vos sessions."
            action={
              <Button variant="outline" onClick={() => setFilter('all')}>
                Afficher tous les lives
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="learner-lives__grid">
            {paginated.map((live) => {
            const statusMeta = liveStatusMeta(live.status)
            const modeMeta = accessModeMeta(live.access_mode)
            const isEnrolledOnly = live.access_mode === 'enrolled_only'
            const canJoin = live.status === 'live'

            return (
              <Card key={live.id} className="learner-live-card" hover>
                <div className="learner-live-card__top">
                  <span
                    className={`learner-live-card__icon learner-live-card__icon--${live.status}`}
                    aria-hidden="true"
                  >
                    <Radio size={22} />
                  </span>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <h2 className="learner-live-card__title">{live.title}</h2>

                <div className="learner-live-card__course">
                  <BookOpen size={14} />
                  {live.course?.title ?? 'Formation'}
                </div>

                <div className="learner-live-card__meta">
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

                <div className="learner-live-card__actions">
                  {isEnrolledOnly ? (
                    <Button
                      size="sm"
                      icon={<Play size={15} />}
                      loading={joiningId === live.id}
                      disabled={!canJoin || joiningId !== null}
                      onClick={() => void handleJoin(live)}
                    >
                      {live.status === 'live'
                        ? 'Rejoindre le live'
                        : live.status === 'scheduled'
                          ? 'Pas encore démarré'
                          : 'Live terminé'}
                    </Button>
                  ) : (
                    <Link
                      to={`/live/${live.slug}`}
                      className="btn btn--primary btn--sm"
                    >
                      <Link2 size={15} /> Accéder au live
                    </Link>
                  )}

                  {!isEnrolledOnly && (
                    <Link
                      to={`/live/${live.slug}`}
                      className="icon-btn"
                      title="Ouvrir la page du live"
                      aria-label="Ouvrir la page du live"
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
            total={visible.length}
            perPage={PAGE_SIZE}
          />
        </>
      )}
    </div>
  )
}
