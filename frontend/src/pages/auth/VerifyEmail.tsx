import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Mail, RefreshCw } from 'lucide-react'
import { Alert, Button, Card, Spinner } from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import { getRoleHomePath } from '../../router/role'
import './auth-pages.css'

type VerifyStatus = 'idle' | 'verifying' | 'success' | 'error'

export function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, isAuthenticated, refreshUser } = useAuth()
  const token = searchParams.get('token')
  const started = useRef(false)
  const [status, setStatus] = useState<VerifyStatus>(token ? 'verifying' : 'idle')
  const [message, setMessage] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const [resendFailed, setResendFailed] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!token || started.current) return

    started.current = true
    let active = true

    async function verify(verifyToken: string) {
      try {
        const response = await authService.verifyEmail(verifyToken)

        if (active) {
          setMessage(response.message || 'Votre adresse e-mail a été vérifiée.')
          setStatus('success')
        }

        if (isAuthenticated) {
          void refreshUser().catch(() => undefined)
        }
      } catch (cause) {
        if (!active) return
        setMessage(toErrorMessage(cause))
        setStatus('error')
      }
    }

    void verify(token)

    return () => {
      active = false
    }
  }, [token, isAuthenticated, refreshUser])

  async function handleResend() {
    setResending(true)
    setResendMessage('')
    setResendFailed(false)

    try {
      const response = await authService.resendVerification()
      setResendMessage(response.message || 'Un nouveau lien a été envoyé.')
    } catch (cause) {
      setResendFailed(true)
      setResendMessage(toErrorMessage(cause))
    } finally {
      setResending(false)
    }
  }

  const homePath = user ? getRoleHomePath(user.role) : '/login'
  const canResend = !token && isAuthenticated && user?.email_verified === false

  return (
    <div className="auth-standalone">
      <Card className="auth-card auth-glass" padding="lg">
        <div className="auth-card__header">
          <span
            className={`auth-icon ${status === 'success' ? 'auth-icon--success' : ''}`}
            aria-hidden="true"
          >
            <Mail size={24} />
          </span>
          <h1 className="auth-card__title">Vérification de l'e-mail</h1>
          <p className="auth-card__subtitle">
            Confirmez votre adresse pour accéder à toutes les fonctionnalités.
          </p>
        </div>

        <div className="auth-verify">
          {status === 'verifying' && (
            <>
              <Spinner size={36} />
              <p className="auth-verify__message">Vérification en cours…</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle2 size={44} color="var(--success-600)" aria-hidden="true" />
              <Alert tone="success" title="E-mail vérifié">
                {message}
              </Alert>
            </>
          )}

          {status === 'error' && (
            <Alert tone="error" title="Vérification impossible">
              {message}
            </Alert>
          )}

          {status === 'idle' && (
            <p className="auth-verify__message">
              {isAuthenticated
                ? 'Votre adresse e-mail n’est pas encore vérifiée. Un lien vous a été envoyé lors de votre inscription.'
                : 'Ouvrez le lien de vérification envoyé à votre adresse e-mail pour activer votre compte.'}
            </p>
          )}

          {canResend && (
            <div className="auth-verify__actions">
              <Button
                variant="outline"
                size="sm"
                loading={resending}
                icon={resending ? undefined : <RefreshCw size={16} />}
                onClick={() => void handleResend()}
              >
                Renvoyer le lien
              </Button>
            </div>
          )}

          {resendMessage && (
            <Alert tone={resendFailed ? 'error' : 'success'}>{resendMessage}</Alert>
          )}

          <div className="auth-verify__actions">
            <Button
              icon={<ArrowRight size={18} />}
              onClick={() => navigate(homePath, { replace: true })}
            >
              {isAuthenticated ? 'Accéder à mon espace' : 'Aller à la connexion'}
            </Button>
          </div>
        </div>

        {!isAuthenticated && (
          <>
            <div className="auth-divider">ou</div>
            <div className="auth-card__footer">
              <Link to="/login" className="auth-inline-link">
                Retour à la connexion
              </Link>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
