import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Hourglass,
  LogIn,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Spinner,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import type { Live, LiveParticipantStatusResult } from '../../entities/live'
import { toErrorMessage } from '../../services/apiClient'
import {
  getParticipantStatus,
  getParticipantTicket,
  getPublicLive,
  joinAsLearner,
  joinPublicLive,
} from '../../services/live.service'
import {
  clearLiveSession,
  publicLiveUrl,
  readParticipantId,
  saveParticipantId,
  saveTicket,
} from '../../services/liveSession'
import {
  accessModeMeta,
  formatLiveDate,
  formatLiveDuration,
  liveStatusMeta,
} from '../../utils/liveMeta'
import './PublicLive.css'

export function PublicLive() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [live, setLive] = useState<Live | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [form, setForm] = useState({ name: '', email: '' })
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')

  const [participantId, setParticipantId] = useState<string | null>(() =>
    slug ? readParticipantId(slug) : null,
  )
  const [status, setStatus] = useState<LiveParticipantStatusResult | null>(null)
  const [statusError, setStatusError] = useState('')
  const [entering, setEntering] = useState(false)
  const enteringRef = useRef(false)
  const liveStatus = live?.status

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    getPublicLive(slug, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setLive(data)
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [slug, reloadKey])

  useEffect(() => {
    if (!user) return

    setForm((current) => ({
      name: current.name || user.name,
      email: current.email || user.email,
    }))
  }, [user])

  useEffect(() => {
    if (!live || live.status !== 'scheduled' || participantId) return

    const interval = window.setInterval(() => {
      getPublicLive(slug)
        .then((fresh) => setLive(fresh))
        .catch(() => undefined)
    }, 10000)

    return () => window.clearInterval(interval)
  }, [live, live?.status, participantId, slug])

  useEffect(() => {
    if (!participantId || !liveStatus) return

    let active = true
    let timer = 0
    const controller = new AbortController()

    async function poll() {
      try {
        const result = await getParticipantStatus(
          participantId!,
          controller.signal,
        )

        if (!active) return

        setStatus(result)
        setStatusError('')
        setLive((current) => {
          if (!current || current.status === result.live_status) {
            return current
          }

          return { ...current, status: result.live_status }
        })

        if (
          result.participant.status === 'rejected' ||
          result.live_status === 'ended'
        ) {
          return
        }

        if (
          result.participant.status === 'admitted' &&
          result.live_status === 'live' &&
          !enteringRef.current
        ) {
          enteringRef.current = true
          setEntering(true)

          try {
            const ticketResult = await getParticipantTicket(participantId!)

            if (!active) return

            saveTicket(slug, ticketResult.ticket)
            navigate(`/live/${slug}/room`)
            return
          } catch (cause) {
            enteringRef.current = false
            if (active) {
              setEntering(false)
              setStatusError(toErrorMessage(cause))
            }
          }
        }
      } catch (cause) {
        if (active && !controller.signal.aborted) {
          setStatusError(toErrorMessage(cause))
        }
      }

      if (active) {
        timer = window.setTimeout(() => void poll(), 3000)
      }
    }

    void poll()

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [participantId, liveStatus, navigate, slug])

  function resetRequest() {
    clearLiveSession(slug)
    enteringRef.current = false
    setEntering(false)
    setParticipantId(null)
    setStatus(null)
    setStatusError('')
    setJoinError('')
  }

  async function handlePublicJoin(event: FormEvent) {
    event.preventDefault()
    setJoinError('')

    if (form.name.trim().length < 2) {
      setJoinError('Indiquez votre nom complet.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setJoinError('Indiquez une adresse e-mail valide.')
      return
    }

    setJoining(true)

    try {
      const result = await joinPublicLive(slug, {
        name: form.name.trim(),
        email: form.email.trim(),
      })

      if (result.ticket) {
        saveTicket(slug, result.ticket)
        navigate(`/live/${slug}/room`)
        return
      }

      saveParticipantId(slug, result.participant.id)
      setParticipantId(result.participant.id)
    } catch (cause) {
      setJoinError(toErrorMessage(cause))
    } finally {
      setJoining(false)
    }
  }

  async function handleLearnerJoin() {
    if (!live) return

    setJoining(true)
    setJoinError('')

    try {
      const result = await joinAsLearner(live.id)

      if (!result.ticket) {
        setJoinError('Aucun billet d’accès reçu.')
        return
      }

      saveTicket(slug, result.ticket)
      navigate(`/live/${slug}/room`)
    } catch (cause) {
      setJoinError(toErrorMessage(cause))
    } finally {
      setJoining(false)
    }
  }

  if (loading) {
    return (
      <div className="public-live container">
        <Card className="public-live__loading">
          <Spinner size={34} />
          <span>Chargement du live…</span>
        </Card>
      </div>
    )
  }

  if (error || !live) {
    return (
      <div className="public-live container">
        <Card className="public-live__state">
          <Alert tone="error" title="Live introuvable">
            {error || 'Ce live n’existe pas ou n’est plus disponible.'}
          </Alert>
          <div className="public-live__state-actions">
            <Button
              variant="outline"
              icon={<RotateCcw size={16} />}
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Réessayer
            </Button>
            <Link to="/courses" className="btn btn--ghost">
              Voir le catalogue
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  const statusMeta = liveStatusMeta(live.status)
  const modeMeta = accessModeMeta(live.access_mode)
  const isEnrolledOnly = live.access_mode === 'enrolled_only'
  const isWaitingMode = live.access_mode === 'public_waiting_room'
  const canDirectJoin = live.status === 'live'

  const loginState = { from: location.pathname }

  return (
    <div className="public-live container">
      <Card className="public-live__hero">
        <div className="public-live__hero-top">
          <span className="public-live__brand" aria-hidden="true">
            <Radio size={22} />
          </span>
          <Badge tone={statusMeta.tone} dot>
            {statusMeta.label}
          </Badge>
        </div>

        <h1 className="public-live__title">{live.title}</h1>

        <div className="public-live__course">
          <BookOpen size={15} />
          {live.course?.title ?? 'Formation'}
        </div>

        <div className="public-live__meta">
          <span>
            <Users size={15} /> {modeMeta.label}
          </span>
          <span>
            <Clock3 size={15} />
            {live.status === 'live'
              ? `En direct depuis ${formatLiveDate(live.started_at)}`
              : `Prévu le ${formatLiveDate(live.scheduled_at)}`}
          </span>
          <span>
            <Clock3 size={15} /> Durée prévue : {formatLiveDuration(live.duration)}
          </span>
        </div>

        <p className="public-live__description">{modeMeta.description}</p>
      </Card>

      {live.status === 'ended' ? (
        <Card className="public-live__panel">
          <div className="public-live__ended">
            <XCircle size={34} />
            <div>
              <h2>Ce live est terminé</h2>
              <p>
                La session est close. Contactez l’enseignant pour accéder au
                replay ou à une prochaine session.
              </p>
            </div>
          </div>
        </Card>
      ) : participantId ? (
        <Card className="public-live__panel">
          <div className="public-live__waiting">
            <span className="public-live__waiting-icon" aria-hidden="true">
              {status?.participant.status === 'admitted' ? (
                <CheckCircle2 size={28} />
              ) : status?.participant.status === 'rejected' ? (
                <XCircle size={28} />
              ) : (
                <Hourglass size={28} />
              )}
            </span>

            <h2>
              {status?.participant.status === 'admitted'
                ? 'Vous êtes accepté'
                : status?.participant.status === 'rejected'
                  ? 'Demande refusée'
                  : 'Salle d’attente'}
            </h2>

            {!status ? (
              <p className="public-live__muted">
                Vérification de votre demande…
              </p>
            ) : status.participant.status === 'rejected' ? (
              <p className="public-live__muted">
                L’enseignant n’a pas autorisé votre accès à ce live.
              </p>
            ) : status.participant.status === 'admitted' ? (
              <p className="public-live__muted">
                {status.live_status === 'live'
                  ? 'Connexion à la salle en cours…'
                  : 'L’enseignant vous a accepté. Le live va bientôt démarrer.'}
              </p>
            ) : (
              <p className="public-live__muted">
                Votre demande a bien été envoyée. L’enseignant doit vous
                accepter avant que vous puissiez entrer.
              </p>
            )}

            {status?.participant.status === 'admitted' &&
              status.live_status === 'live' && (
                <div className="public-live__inline-loader">
                  <Spinner size={22} />
                  <span>Préparation de votre accès…</span>
                </div>
              )}

            {statusError && (
              <Alert tone="warning" title="Information">
                {statusError}
              </Alert>
            )}

            <div className="public-live__waiting-actions">
              {status?.participant.status === 'admitted' &&
                status.live_status !== 'live' && (
                  <Button
                    variant="outline"
                    icon={<RefreshCw size={15} />}
                    onClick={() => setReloadKey((value) => value + 1)}
                  >
                    Actualiser
                  </Button>
                )}
              <Button variant="ghost" onClick={resetRequest}>
                {status?.participant.status === 'rejected'
                  ? 'Faire une nouvelle demande'
                  : 'Quitter la salle d’attente'}
              </Button>
            </div>

            {entering && (
              <span className="public-live__muted">
                Ne fermez pas cette page.
              </span>
            )}
          </div>
        </Card>
      ) : isEnrolledOnly ? (
        <Card className="public-live__panel">
          <div className="public-live__access">
            <span className="public-live__access-icon" aria-hidden="true">
              <ShieldCheck size={26} />
            </span>
            <h2>Accès réservé aux inscrits</h2>
            <p className="public-live__muted">
              Ce live est réservé aux apprenants inscrits à la formation{' '}
              <strong>{live.course?.title ?? 'associée'}</strong>.
            </p>

            {!isAuthenticated ? (
              <>
                <p className="public-live__muted">
                  Connectez-vous avec votre compte apprenant pour rejoindre la
                  session.
                </p>
                <div className="public-live__access-actions">
                  <Link
                    to="/login"
                    state={loginState}
                    className="btn btn--primary"
                  >
                    <LogIn size={16} /> Se connecter
                  </Link>
                  <Link to="/register" className="btn btn--ghost">
                    Créer un compte
                  </Link>
                </div>
              </>
            ) : user?.role === 'learner' ? (
              <>
                {!canDirectJoin && (
                  <Alert tone="info" title="Live programmé">
                    Le live n’a pas encore démarré. Revenez sur cette page dès
                    le début de la session.
                  </Alert>
                )}

                {joinError && (
                  <Alert tone="error" title="Accès impossible">
                    {joinError}
                  </Alert>
                )}

                <Button
                  icon={<Radio size={16} />}
                  loading={joining}
                  disabled={!canDirectJoin}
                  onClick={() => void handleLearnerJoin()}
                >
                  {canDirectJoin
                    ? 'Rejoindre le live'
                    : 'En attente du démarrage'}
                </Button>
              </>
            ) : (
              <Alert tone="warning" title="Compte incompatible">
                Seuls les apprenants inscrits à ce cours peuvent rejoindre ce
                live.
              </Alert>
            )}
          </div>
        </Card>
      ) : (
        <Card className="public-live__panel">
          <form className="public-live__form" onSubmit={handlePublicJoin}>
            <div className="public-live__form-head">
              <h2>
                {isWaitingMode
                  ? 'Demander l’accès au live'
                  : 'Rejoindre le live'}
              </h2>
              <p className="public-live__muted">
                {isWaitingMode
                  ? 'Votre demande sera soumise à l’enseignant. Vous entrerez dès qu’elle sera acceptée.'
                  : 'Renseignez votre nom pour rejoindre la salle immédiatement.'}
              </p>
            </div>

            {!isWaitingMode && !canDirectJoin && (
              <Alert tone="info" title="Live programmé">
                Le live n’a pas encore démarré. Cette page se met à jour
                automatiquement.
              </Alert>
            )}

            <Input
              label="Nom complet"
              placeholder="Ex. Awa Diop"
              value={form.name}
              onChange={(event) => {
                setForm((current) => ({ ...current, name: event.target.value }))
                setJoinError('')
              }}
            />

            <Input
              label="Adresse e-mail"
              type="email"
              placeholder="vous@exemple.com"
              value={form.email}
              onChange={(event) => {
                setForm((current) => ({ ...current, email: event.target.value }))
                setJoinError('')
              }}
            />

            {joinError && (
              <Alert tone="error" title="Connexion impossible">
                {joinError}
              </Alert>
            )}

            <div className="public-live__form-actions">
              <Button
                type="submit"
                icon={<Radio size={16} />}
                loading={joining}
                disabled={!isWaitingMode && !canDirectJoin}
              >
                {isWaitingMode
                  ? 'Envoyer ma demande'
                  : 'Rejoindre maintenant'}
              </Button>
              <span className="public-live__muted">
                Lien : {publicLiveUrl(live.slug)}
              </span>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
