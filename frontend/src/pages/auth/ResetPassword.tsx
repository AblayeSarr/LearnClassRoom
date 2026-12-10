import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react'
import { Alert, Button, Card, PasswordInput } from '../../components/ui'
import { useToast } from '../../hooks/useToast'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import './auth-pages.css'

export function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Ce lien de réinitialisation est invalide ou expiré.')
      return
    }

    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    if (password !== confirmation) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }

    setSubmitting(true)

    try {
      const response = await authService.resetPassword({
        token,
        password,
        password_confirmation: confirmation,
      })
      toast.success(response.message || 'Votre mot de passe a été réinitialisé.')
      navigate('/login', { replace: true })
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-standalone">
      <Card className="auth-card auth-glass" padding="lg">
        <div className="auth-card__header">
          <span className="auth-icon auth-icon--success" aria-hidden="true">
            <Lock size={24} />
          </span>
          <h1 className="auth-card__title">Nouveau mot de passe</h1>
          <p className="auth-card__subtitle">
            Choisissez un nouveau mot de passe pour sécuriser votre compte.
          </p>
        </div>

        {!token && (
          <Alert tone="error" title="Lien invalide">
            Le lien de réinitialisation est absent ou expiré. Demandez un nouveau
            lien pour continuer.
          </Alert>
        )}

        <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
          {error && <Alert tone="error">{error}</Alert>}

          <PasswordInput
            label="Nouveau mot de passe"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="8 caractères minimum"
            hint="Utilisez au moins 8 caractères."
            autoComplete="new-password"
            disabled={submitting || !token}
          />

          <PasswordInput
            label="Confirmer le mot de passe"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="Répétez votre mot de passe"
            autoComplete="new-password"
            disabled={submitting || !token}
          />

          <Button
            type="submit"
            fullWidth
            loading={submitting}
            disabled={!token}
            icon={submitting ? undefined : <CheckCircle2 size={18} />}
          >
            {submitting ? 'Enregistrement…' : 'Réinitialiser le mot de passe'}
          </Button>
        </form>

        <div className="auth-divider">ou</div>

        <div className="auth-card__footer">
          <Link to="/forgot-password" className="auth-inline-link">
            <ArrowLeft size={15} /> Demander un nouveau lien
          </Link>
        </div>
      </Card>
    </div>
  )
}
