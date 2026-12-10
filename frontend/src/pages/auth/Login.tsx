import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Lock, Mail } from 'lucide-react'
import { Alert, Button, Card, Input, PasswordInput } from '../../components/ui'
import type { UserRole } from '../../entities/user'
import { useAuth } from '../../contexts/useAuth'
import { toErrorMessage } from '../../services/apiClient'
import { getRoleHomePath } from '../../router/role'
import './auth-pages.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function redirectPath(role: UserRole): string {
    const state: unknown = location.state

    if (typeof state === 'object' && state !== null && 'from' in state) {
      const from: unknown = state.from

      if (typeof from === 'string' && from.startsWith('/')) {
        return from
      }
    }

    return getRoleHomePath(role)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Veuillez saisir une adresse e-mail valide.')
      return
    }

    if (!password) {
      setError('Veuillez saisir votre mot de passe.')
      return
    }

    setSubmitting(true)

    try {
      const response = await login({ email: email.trim(), password })
      navigate(redirectPath(response.user.role), { replace: true })
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="auth-card auth-glass" padding="lg">
      <div className="auth-card__header">
        <span className="auth-icon" aria-hidden="true">
          <Lock size={24} />
        </span>
        <h1 className="auth-card__title">Bon retour</h1>
        <p className="auth-card__subtitle">
          Connectez-vous pour retrouver votre espace d'apprentissage.
        </p>
      </div>

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}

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

        <div className="auth-field-row">
          <Link to="/forgot-password" className="auth-inline-link">
            Mot de passe oublié ?
          </Link>
        </div>

        <PasswordInput
          label="Mot de passe"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Votre mot de passe"
          autoComplete="current-password"
          disabled={submitting}
        />

        <Button
          type="submit"
          fullWidth
          loading={submitting}
          icon={submitting ? undefined : <ArrowRight size={18} />}
        >
          {submitting ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>

      <div className="auth-divider">ou</div>

      <div className="auth-card__footer">
        Pas encore de compte ? <Link to="/register">Créer un compte</Link>
      </div>
    </Card>
  )
}
