import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Mail, User } from 'lucide-react'
import { Alert, Button, Card, Input, PasswordInput } from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import { getRoleHomePath } from '../../router/role'
import './auth-pages.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_HINT =
  '8 caractères minimum, avec au moins une minuscule et un chiffre.'

function getPasswordError(password: string): string | null {
  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères.'
  }

  if (!/[a-z]/.test(password)) {
    return 'Le mot de passe doit contenir au moins une minuscule.'
  }

  if (!/[0-9]/.test(password)) {
    return 'Le mot de passe doit contenir au moins un chiffre.'
  }

  return null
}

interface VerificationNotice {
  message: string
  homePath: string
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const [resendFailed, setResendFailed] = useState(false)
  const [verification, setVerification] = useState<VerificationNotice | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!verification) return

    const timer = window.setTimeout(() => {
      navigate(verification.homePath, { replace: true })
    }, 8000)

    return () => window.clearTimeout(timer)
  }, [verification, navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (name.trim().length < 2) {
      setError('Veuillez saisir votre nom complet.')
      return
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Veuillez saisir une adresse e-mail valide.')
      return
    }

    const passwordError = getPasswordError(password)

    if (passwordError) {
      setError(passwordError)
      return
    }

    if (password !== confirmation) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }

    setSubmitting(true)

    try {
      const response = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: confirmation,
      })

      const homePath = getRoleHomePath(response.user.role)

      if (response.verification_required) {
        setVerification({
          message:
            response.message ||
            'Un lien de vérification a été envoyé à votre adresse e-mail.',
          homePath,
        })
        return
      }

      navigate(homePath, { replace: true })
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setSubmitting(false)
    }
  }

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

  return (
    <Card className="auth-card auth-glass" padding="lg">
      <div className="auth-card__header">
        <span className="auth-icon" aria-hidden="true">
          <User size={24} />
        </span>
        <h1 className="auth-card__title">Créer un compte</h1>
        <p className="auth-card__subtitle">
          Rejoignez la plateforme et commencez à apprendre dès aujourd'hui.
        </p>
      </div>

      {verification ? (
        <div className="auth-notice">
          <Alert tone="warning" title="Vérifiez votre boîte mail">
            {verification.message}
          </Alert>
          <div className="auth-notice__actions">
            <Button
              variant="outline"
              size="sm"
              loading={resending}
              onClick={() => void handleResend()}
            >
              Renvoyer le lien
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(verification.homePath, { replace: true })}
            >
              Accéder à mon espace
            </Button>
          </div>
          {resendMessage && (
            <Alert tone={resendFailed ? 'error' : 'success'}>{resendMessage}</Alert>
          )}
          <p className="auth-notice__hint">
            Vous serez redirigé automatiquement vers votre espace dans quelques
            secondes.
          </p>
        </div>
      ) : (
        <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
          {error && <Alert tone="error">{error}</Alert>}

          <Input
            label="Nom complet"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Votre nom et prénom"
            icon={<User size={18} />}
            autoComplete="name"
            disabled={submitting}
          />

          <Input
            label="Adresse e-mail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="vous@exemple.com"
            icon={<Mail size={18} />}
            autoComplete="email"
            disabled={submitting}
          />

          <PasswordInput
            label="Mot de passe"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="8 caractères minimum"
            hint={PASSWORD_HINT}
            autoComplete="new-password"
            disabled={submitting}
          />

          <PasswordInput
            label="Confirmer le mot de passe"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="Répétez votre mot de passe"
            autoComplete="new-password"
            disabled={submitting}
          />

          <Button
            type="submit"
            fullWidth
            loading={submitting}
            icon={submitting ? undefined : <ArrowRight size={18} />}
          >
            {submitting ? 'Création…' : 'Créer mon compte'}
          </Button>
        </form>
      )}

      <div className="auth-divider">ou</div>

      <div className="auth-card__footer">
        Déjà inscrit ? <Link to="/login">Se connecter</Link>
      </div>
    </Card>
  )
}
