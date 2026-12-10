import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, Send } from 'lucide-react'
import { Alert, Button, Card, Input } from '../../components/ui'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import './auth-pages.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Veuillez saisir une adresse e-mail valide.')
      return
    }

    setSubmitting(true)

    try {
      const response = await authService.forgotPassword(email.trim())
      setSuccessMessage(
        response.message ||
          'Si un compte existe avec cette adresse, un lien de réinitialisation vous a été envoyé.',
      )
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
          <Mail size={24} />
        </span>
        <h1 className="auth-card__title">Mot de passe oublié ?</h1>
        <p className="auth-card__subtitle">
          Saisissez votre adresse e-mail pour recevoir un lien de
          réinitialisation.
        </p>
      </div>

      <form className="auth-card__form" onSubmit={handleSubmit} noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        {successMessage && (
          <Alert tone="success" title="Demande envoyée">
            {successMessage}
          </Alert>
        )}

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

        <Button
          type="submit"
          fullWidth
          loading={submitting}
          icon={submitting ? undefined : <Send size={18} />}
        >
          {submitting ? 'Envoi en cours…' : 'Recevoir le lien'}
        </Button>
      </form>

      <div className="auth-divider">ou</div>

      <div className="auth-card__footer">
        <Link to="/login" className="auth-inline-link">
          <ArrowLeft size={15} /> Retour à la connexion
        </Link>
      </div>
    </Card>
  )
}
