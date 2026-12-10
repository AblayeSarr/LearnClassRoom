import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Monitor, RefreshCw, Trash2 } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Skeleton,
  Spinner,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { useToast } from '../../hooks/useToast'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import type { Session } from '../../entities/auth'
import './auth-pages.css'

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date invalide'

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function Sessions() {
  const navigate = useNavigate()
  const toast = useToast()
  const { clearSession } = useAuth()
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [target, setTarget] = useState<Session | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [logoutAllOpen, setLogoutAllOpen] = useState(false)
  const [loggingOutAll, setLoggingOutAll] = useState(false)

  const loadSessions = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await authService.listSessions()
      setSessions(data)
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  async function handleRevoke() {
    if (!target) return

    setRevoking(true)

    try {
      const response = await authService.revokeSession(target.session_id)
      setSessions((current) =>
        current.filter((item) => item.session_id !== target.session_id),
      )
      toast.success(response.message || 'La session a été révoquée.')

      if (target.is_current) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }

      setTarget(null)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setRevoking(false)
    }
  }

  async function handleLogoutAll() {
    setLoggingOutAll(true)

    try {
      const response = await authService.logoutAll()
      toast.success(response.message || 'Toutes les sessions ont été fermées.')
      setLogoutAllOpen(false)
      clearSession()
      navigate('/login', { replace: true })
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setLoggingOutAll(false)
    }
  }

  return (
    <div className="auth-account">
      <PageHeader
        eyebrow="Sécurité"
        title="Sessions actives"
        description="Suivez les appareils connectés à votre compte et fermez ceux que vous ne reconnaissez pas."
        backTo="/dashboard"
        backLabel="Retour au tableau de bord"
        actions={
          <>
            <Button
              variant="outline"
              icon={<RefreshCw size={16} />}
              loading={loading}
              onClick={() => void loadSessions()}
            >
              Actualiser
            </Button>
            <Button
              variant="danger"
              icon={<LogOut size={16} />}
              onClick={() => setLogoutAllOpen(true)}
            >
              Déconnecter toutes les sessions
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="error" title="Impossible de charger les sessions">
          {error}
          <div className="auth-form-actions">
            <Button size="sm" variant="outline" onClick={() => void loadSessions()}>
              Réessayer
            </Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <Card className="auth-glass" padding="lg">
          <div className="auth-state">
            <Spinner size={34} />
            <span>Chargement de vos sessions…</span>
            <div className="auth-state__stack">
              <Skeleton height={92} />
              <Skeleton height={92} />
            </div>
          </div>
        </Card>
      ) : !error && sessions.length === 0 ? (
        <Card className="auth-glass" padding="lg">
          <EmptyState
            icon={<Monitor size={30} />}
            title="Aucune session active"
            description="Aucun appareil n'est connecté à votre compte pour le moment."
            action={
              <Button variant="outline" onClick={() => void loadSessions()}>
                Actualiser
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="auth-session-list">
          {sessions.map((session) => (
            <article
              key={session.session_id}
              className={`auth-session ${session.is_current ? 'auth-session--current' : ''}`}
            >
              <div className="auth-session__head">
                <span className="auth-session__icon" aria-hidden="true">
                  <Monitor size={18} />
                </span>
                <div className="auth-session__details">
                  <strong>
                    {session.is_current ? 'Cet appareil' : 'Appareil distant'}
                  </strong>
                  <span>{session.user_agent ?? 'Appareil inconnu'}</span>
                </div>
                {session.is_current && <Badge tone="primary" dot>Actuelle</Badge>}
              </div>

              <div className="auth-session__meta">
                <span>Adresse IP : {session.ip_address ?? 'Inconnue'}</span>
                <span>Dernière activité : {formatDate(session.last_used_at)}</span>
                <span>Expire le : {formatDate(session.expires_at)}</span>
              </div>

              <div className="auth-session__actions">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={15} />}
                  onClick={() => setTarget(session)}
                >
                  Révoquer
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={target !== null}
        onClose={() => setTarget(null)}
        onConfirm={() => void handleRevoke()}
        title="Révoquer cette session ?"
        message={
          target?.is_current
            ? 'Il s’agit de votre session actuelle : vous serez déconnecté immédiatement.'
            : 'Cet appareil sera déconnecté de votre compte immédiatement.'
        }
        confirmLabel="Révoquer"
        danger
        loading={revoking}
      />

      <ConfirmDialog
        open={logoutAllOpen}
        onClose={() => setLogoutAllOpen(false)}
        onConfirm={() => void handleLogoutAll()}
        title="Déconnecter toutes les sessions ?"
        message="Vous serez déconnecté de tous vos appareils, y compris de celui-ci."
        confirmLabel="Tout déconnecter"
        danger
        loading={loggingOutAll}
      />
    </div>
  )
}
