import { Fragment, useEffect, useState, type ReactNode } from 'react'
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock3,
  History,
  Mail,
  RotateCcw,
  Search,
  UserRound,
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
  PageHeader,
  Pagination,
  Segmented,
  Select,
  Skeleton,
} from '../ui'
import type { Pagination as PaginationData } from '../../entities/api'
import type {
  EndedLiveDetails,
  Live,
  LiveDateSort,
  LiveDurationRange,
  LiveParticipant,
  LiveParticipantStatus,
} from '../../entities/live'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { toErrorMessage } from '../../services/apiClient'
import {
  getEndedLiveDetails,
  getEndedLives,
} from '../../services/live.service'
import {
  accessModeMeta,
  formatLiveDate,
  formatLiveDuration,
} from '../../utils/liveMeta'
import './EndedLivesView.css'

type DurationFilter = LiveDurationRange | 'all'

const PAGE_SIZE = 8

const DURATION_OPTIONS: Array<{ value: DurationFilter; label: string }> = [
  { value: 'all', label: 'Toutes' },
  { value: 'short', label: '< 30 min' },
  { value: 'medium', label: '30 à 60 min' },
  { value: 'long', label: '> 60 min' },
]

const SORT_OPTIONS: Array<{ value: LiveDateSort; label: string }> = [
  { value: 'date_desc', label: 'Date récente' },
  { value: 'date_asc', label: 'Date ancienne' },
]

const PARTICIPANT_STATUS_META: Record<
  LiveParticipantStatus,
  { label: string; tone: 'success' | 'warning' | 'danger' }
> = {
  waiting: { label: 'En attente', tone: 'warning' },
  admitted: { label: 'Admis', tone: 'success' },
  rejected: { label: 'Refusé', tone: 'danger' },
}

function participantName(participant: LiveParticipant): string {
  return participant.user?.name ?? participant.guest_name ?? 'Participant'
}

function participantEmail(participant: LiveParticipant): string {
  return participant.user?.email ?? participant.guest_email ?? '—'
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon?: ReactNode
  label: string
  value: ReactNode
}) {
  return (
    <div className="ended-lives__detail">
      <span className="ended-lives__detail-label">
        {icon}
        {label}
      </span>
      <strong className="ended-lives__detail-value">{value}</strong>
    </div>
  )
}

function EndedLiveDetailsCard({
  live,
  details,
  loading,
  error,
  onClose,
  onRetry,
}: {
  live?: Live
  details: EndedLiveDetails | null
  loading: boolean
  error: string
  onClose: () => void
  onRetry: () => void
}) {
  return (
    <Card className="ended-lives__details">
      <div className="ended-lives__details-head">
        <div>
          <span className="ended-lives__details-eyebrow">
            Détails du live terminé
          </span>
          <h2 className="ended-lives__details-title">
            {live?.title ?? 'Live terminé'}
          </h2>
          <p className="ended-lives__details-subtitle">
            {live?.course?.title ?? 'Formation'}
          </p>
        </div>
        <Button
          variant="ghost"
          icon={<X size={17} />}
          aria-label="Fermer le détail du live"
          onClick={onClose}
        />
      </div>

      {loading ? (
        <div className="ended-lives__details-loading">
          <Skeleton height={18} width="40%" />
          <div className="ended-lives__detail-grid">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} height={52} />
            ))}
          </div>
          <Skeleton height={140} />
        </div>
      ) : error ? (
        <div className="ended-lives__details-error">
          <Alert tone="error" title="Impossible de charger le détail">
            {error}
          </Alert>
          <Button
            variant="outline"
            icon={<RotateCcw size={16} />}
            onClick={onRetry}
          >
            Réessayer
          </Button>
        </div>
      ) : details ? (
        <>
          <div className="ended-lives__detail-grid">
            <DetailItem
              icon={<BookOpen size={14} />}
              label="Formation"
              value={details.live.course?.title ?? '—'}
            />
            <DetailItem
              icon={<UserRound size={14} />}
              label="Enseignant"
              value={details.live.teacher?.name ?? '—'}
            />
            <DetailItem
              icon={<Users size={14} />}
              label="Accès"
              value={accessModeMeta(details.live.access_mode).label}
            />
            <DetailItem
              icon={<CalendarDays size={14} />}
              label="Prévu le"
              value={formatLiveDate(details.live.scheduled_at)}
            />
            <DetailItem
              icon={<Clock3 size={14} />}
              label="Début"
              value={formatLiveDate(details.live.started_at)}
            />
            <DetailItem
              icon={<Clock3 size={14} />}
              label="Fin"
              value={formatLiveDate(details.live.ended_at)}
            />
            <DetailItem
              icon={<Clock3 size={14} />}
              label="Durée"
              value={formatLiveDuration(details.live.duration)}
            />
            <DetailItem
              label="Statut"
              value={<Badge tone="neutral" dot>Terminé</Badge>}
            />
            <DetailItem
              icon={<Mail size={14} />}
              label="Contact enseignant"
              value={details.live.teacher?.email ?? '—'}
            />
          </div>

          <div className="ended-lives__participants">
            <div className="ended-lives__participants-head">
              <h3>
                <Users size={17} />
                Participants ({details.participants.length})
              </h3>
            </div>

            {details.participants.length === 0 ? (
              <p className="ended-lives__muted">
                Aucun participant enregistré pour ce live.
              </p>
            ) : (
              <div className="table-wrapper">
                <table className="table ended-lives__participants-table">
                  <thead>
                    <tr>
                      <th>Participant</th>
                      <th>Email</th>
                      <th>Statut</th>
                      <th>Inscrit le</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.participants.map((participant) => {
                      const statusMeta =
                        PARTICIPANT_STATUS_META[participant.status]

                      return (
                        <tr key={participant.id}>
                          <td>
                            <span className="ended-lives__participant">
                              <UserRound size={15} />
                              <strong>{participantName(participant)}</strong>
                            </span>
                          </td>
                          <td>
                            <span className="ended-lives__date">
                              <Mail size={14} />
                              {participantEmail(participant)}
                            </span>
                          </td>
                          <td>
                            <Badge tone={statusMeta.tone} dot>
                              {statusMeta.label}
                            </Badge>
                          </td>
                          <td>{formatLiveDate(participant.created_at)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </Card>
  )
}

export function EndedLivesView({
  eyebrow,
  title,
  description,
  scopeLabel,
  backTo,
  backLabel,
}: {
  eyebrow: string
  title: string
  description: string
  scopeLabel: string
  backTo?: string
  backLabel?: string
}) {
  const [lives, setLives] = useState<Live[]>([])
  const [pagination, setPagination] = useState<PaginationData | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [duration, setDuration] = useState<DurationFilter>('all')
  const [sort, setSort] = useState<LiveDateSort>('date_desc')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [details, setDetails] = useState<EndedLiveDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [detailsReloadKey, setDetailsReloadKey] = useState(0)

  const debouncedSearch = useDebouncedValue(search, 350)

  useEffect(() => {
    setPage(1)
    setSelectedId(null)
  }, [debouncedSearch, duration, sort])

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    getEndedLives(
      {
        page,
        perPage: PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        duration: duration === 'all' ? undefined : duration,
        sort,
      },
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) return
        setLives(data.lives ?? [])
        setPagination(data.pagination ?? null)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [page, debouncedSearch, duration, sort, reloadKey])

  useEffect(() => {
    if (!selectedId) {
      setDetails(null)
      setDetailsError('')
      return
    }

    const controller = new AbortController()

    setDetails(null)
    setDetailsLoading(true)
    setDetailsError('')

    getEndedLiveDetails(selectedId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setDetails(data)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setDetailsError(toErrorMessage(cause))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailsLoading(false)
      })

    return () => controller.abort()
  }, [selectedId, detailsReloadKey])

  function resetFilters() {
    setSearch('')
    setDuration('all')
    setSort('date_desc')
    setPage(1)
    setSelectedId(null)
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage)
    setSelectedId(null)
  }

  function toggleDetails(liveId: string) {
    setSelectedId((current) => (current === liveId ? null : liveId))
  }

  const total = pagination?.total ?? 0
  const hasFilters = Boolean(search) || duration !== 'all' || sort !== 'date_desc'

  return (
    <div className="ended-lives">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        backTo={backTo}
        backLabel={backLabel}
      />

      <div className="toolbar ended-lives__toolbar">
        <div className="search-bar ended-lives__search">
          <span className="search-bar__icon" aria-hidden="true">
            <Search size={17} />
          </span>
          <Input
            type="search"
            placeholder="Rechercher par titre de cours…"
            aria-label="Rechercher un live terminé par titre de cours"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <Segmented
          label="Filtrer par durée"
          options={DURATION_OPTIONS}
          value={duration}
          onChange={setDuration}
        />

        <Select
          className="ended-lives__sort"
          aria-label="Trier par date"
          options={SORT_OPTIONS}
          value={sort}
          onChange={(event) => setSort(event.target.value as LiveDateSort)}
        />

        {!loading && !error && (
          <span className="ended-lives__summary">
            {total} live{total > 1 ? 's' : ''} terminé{total > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {error ? (
        <Card className="ended-lives__state">
          <Alert tone="error" title="Impossible de charger les lives terminés">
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
      ) : !loading && total === 0 ? (
        <Card className="ended-lives__state">
          <EmptyState
            icon={<History size={30} />}
            title={hasFilters ? 'Aucun live ne correspond' : 'Aucun live terminé'}
            description={
              hasFilters
                ? 'Essayez un autre titre de cours, une autre durée ou un autre tri.'
                : `${scopeLabel} apparaîtront ici une fois leurs sessions terminées.`
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <Card className="ended-lives__table-card" padding="none" flat>
            <div className="table-wrapper">
              <table className="table ended-lives__table">
                <thead>
                  <tr>
                    <th>Titre</th>
                    <th>Formation</th>
                    <th>Date de fin</th>
                    <th>Durée</th>
                    <th>Statut</th>
                    <th aria-label="Détails" />
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? Array.from({ length: PAGE_SIZE }, (_, index) => (
                        <tr key={index}>
                          <td><Skeleton width="70%" /></td>
                          <td><Skeleton width="55%" /></td>
                          <td><Skeleton width="80%" /></td>
                          <td><Skeleton width={60} /></td>
                          <td><Skeleton width={70} /></td>
                          <td><Skeleton width={18} /></td>
                        </tr>
                      ))
                    : lives.map((live) => {
                        const isSelected = selectedId === live.id

                        return (
                          <Fragment key={live.id}>
                            {isSelected && (
                              <tr className="ended-lives__details-row">
                                <td colSpan={6}>
                                  <EndedLiveDetailsCard
                                    live={details?.live ?? live}
                                    details={details}
                                    loading={detailsLoading}
                                    error={detailsError}
                                    onClose={() => setSelectedId(null)}
                                    onRetry={() =>
                                      setDetailsReloadKey((value) => value + 1)
                                    }
                                  />
                                </td>
                              </tr>
                            )}
                            <tr
                              className={`ended-lives__row ${isSelected ? 'ended-lives__row--selected' : ''}`}
                              onClick={() => toggleDetails(live.id)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault()
                                  toggleDetails(live.id)
                                }
                              }}
                              tabIndex={0}
                              role="button"
                              aria-expanded={isSelected}
                            >
                              <td className="ended-lives__title">{live.title}</td>
                              <td>
                                <span className="ended-lives__course">
                                  <BookOpen size={14} />
                                  {live.course?.title ?? 'Formation'}
                                </span>
                              </td>
                              <td>
                                <span className="ended-lives__date">
                                  <CalendarDays size={14} />
                                  {formatLiveDate(live.ended_at ?? live.scheduled_at)}
                                </span>
                              </td>
                              <td>
                                <span className="ended-lives__date">
                                  <Clock3 size={14} />
                                  {formatLiveDuration(live.duration)}
                                </span>
                              </td>
                              <td>
                                <Badge tone="neutral" dot>Terminé</Badge>
                              </td>
                              <td>
                                <ChevronDown
                                  size={17}
                                  className={`ended-lives__chevron ${isSelected ? 'ended-lives__chevron--open' : ''}`}
                                />
                              </td>
                            </tr>
                          </Fragment>
                        )
                      })}
                </tbody>
              </table>
            </div>
          </Card>

          {!loading && (
            <Pagination
              page={page}
              totalPages={pagination?.total_pages ?? 1}
              onPageChange={handlePageChange}
              total={total}
              perPage={PAGE_SIZE}
              showWhenSinglePage
            />
          )}
        </>
      )}
    </div>
  )
}
