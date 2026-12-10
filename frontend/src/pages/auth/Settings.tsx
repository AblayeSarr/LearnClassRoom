import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Check, KeyRound, Mail, TriangleAlert } from 'lucide-react'
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  Input,
  PageHeader,
  PasswordInput,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { useToast } from '../../hooks/useToast'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import './auth-pages.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
type FormKey = 'password' | 'email' | 'delete'

export function Settings() {
  const { user, updateUser, clearSession } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const userEmail = user?.email ?? ''
  const [email, setEmail] = useState(userEmail)
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [desactivation, setDesactivation] = useState('')
  const [errors, setErrors] = useState<Record<FormKey, string>>({
    password: '',
    email: '',
    delete: '',
  })
  const [busy, setBusy] = useState<FormKey | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    setEmail(userEmail)
  }, [userEmail])

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/settings' }} />
  }

  function setFormError(key: FormKey, value: string) {
    setErrors((current) => ({ ...current, [key]: value }))
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('password', '')

    if (!currentPassword) {
      setFormError('password', 'Veuillez saisir votre mot de passe actuel.')
      return
    }

    if (password.length < 8) {
      setFormError('password', 'Le nouveau mot de passe doit contenir au moins 8 caractères.')
      return
    }

    if (password !== confirmation) {
      setFormError('password', 'Les mots de passe ne correspondent pas.')
      return
    }

    setBusy('password')

    try {
      const response = await authService.changePassword({
        current_password: currentPassword,
        password,
        password_confirmation: confirmation,
      })
      toast.success(response.message || 'Votre mot de passe a été modifié.')
      setCurrentPassword('')
      setPassword('')
      setConfirmation('')
    } catch (cause) {
      setFormError('password', toErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('email', '')

    if (!EMAIL_PATTERN.test(email.trim())) {
      setFormError('email', 'Veuillez saisir une adresse e-mail valide.')
      return
    }

    if (email.trim() === user?.email) {
      setFormError('email', 'Cette adresse e-mail est déjà associée à votre compte.')
      return
    }

    if (!emailPassword) {
      setFormError('email', 'Veuillez saisir votre mot de passe actuel.')
      return
    }

    setBusy('email')

    try {
      const response = await authService.changeEmail(email.trim(), emailPassword)
      updateUser(response.user)
      toast.success(response.message || 'Votre adresse e-mail a été modifiée.')
      setEmailPassword('')
    } catch (cause) {
      setFormError('email', toErrorMessage(cause))
    } finally {
      setBusy(null)
    }
  }

  async function handleDeactivate() {
    setBusy('delete')
    setFormError('delete', '')

    try {
      const response = await authService.deleteAccount(deletePassword)
      toast.success(response.message || 'Votre compte a été désactivé.')
      setConfirmOpen(false)
      clearSession()
      navigate('/', { replace: true })
    } catch (cause) {
      setFormError('delete', toErrorMessage(cause))
      setConfirmOpen(false)
    } finally {
      setBusy(null)
    }
  }

  const canDeactivate = desactivation === 'DESACTIVER' && deletePassword.length > 0

  return (
    <div className="auth-account">
      <PageHeader
        eyebrow="Mon compte"
        title="Paramètres"
        description="Gérez vos identifiants de connexion et la sécurité de votre compte."
        backTo="/dashboard"
        backLabel="Retour au tableau de bord"
      />

      <div className="auth-account__stack">
        <Card className="auth-glass" padding="lg">
          <div className="auth-section__head">
            <div>
              <h2 className="auth-section__title">Modifier le mot de passe</h2>
              <p className="auth-section__hint">
                Choisissez un mot de passe unique d'au moins 8 caractères.
              </p>
            </div>
          </div>

          <form className="auth-form-grid" onSubmit={handlePasswordSubmit} noValidate>
            {errors.password && <Alert tone="error">{errors.password}</Alert>}

            <PasswordInput
              label="Mot de passe actuel"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Votre mot de passe actuel"
              autoComplete="current-password"
              disabled={busy !== null}
            />

            <div className="auth-meta-grid">
              <PasswordInput
                label="Nouveau mot de passe"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="8 caractères minimum"
                autoComplete="new-password"
                disabled={busy !== null}
              />
              <PasswordInput
                label="Confirmer le mot de passe"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                placeholder="Répétez le mot de passe"
                autoComplete="new-password"
                disabled={busy !== null}
              />
            </div>

            <div className="auth-form-actions">
              <Button
                type="submit"
                loading={busy === 'password'}
                disabled={busy !== null}
                icon={busy === 'password' ? undefined : <Check size={17} />}
              >
                Mettre à jour le mot de passe
              </Button>
            </div>
          </form>
        </Card>

        <Card className="auth-glass" padding="lg">
          <div className="auth-section__head">
            <div>
              <h2 className="auth-section__title">Changer d'adresse e-mail</h2>
              <p className="auth-section__hint">
                Une vérification pourra être demandée pour la nouvelle adresse.
              </p>
            </div>
          </div>

          <form className="auth-form-grid" onSubmit={handleEmailSubmit} noValidate>
            {errors.email && <Alert tone="error">{errors.email}</Alert>}

            <Input
              label="Nouvelle adresse e-mail"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nouvelle@exemple.com"
              icon={<Mail size={18} />}
              autoComplete="email"
              disabled={busy !== null}
            />

            <PasswordInput
              label="Mot de passe actuel"
              value={emailPassword}
              onChange={(event) => setEmailPassword(event.target.value)}
              placeholder="Confirmez avec votre mot de passe"
              autoComplete="current-password"
              disabled={busy !== null}
            />

            <div className="auth-form-actions">
              <Button
                type="submit"
                variant="outline"
                loading={busy === 'email'}
                disabled={busy !== null}
                icon={busy === 'email' ? undefined : <KeyRound size={16} />}
              >
                Changer d'adresse e-mail
              </Button>
            </div>
          </form>
        </Card>

        <Card className="auth-glass auth-danger" padding="lg">
          <div className="auth-section__head">
            <div>
              <h2 className="auth-section__title">Désactiver le compte</h2>
              <p className="auth-section__hint">
                Cette action est irréversible : vous perdrez l'accès à votre espace
                et à vos cours.
              </p>
            </div>
          </div>

          {errors.delete && <Alert tone="error">{errors.delete}</Alert>}

          <div className="auth-form-grid">
            <PasswordInput
              label="Mot de passe actuel"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              placeholder="Votre mot de passe actuel"
              autoComplete="current-password"
              disabled={busy !== null}
            />

            <Input
              label="Saisissez DESACTIVER pour confirmer"
              value={desactivation}
              onChange={(event) => setDesactivation(event.target.value)}
              placeholder="DESACTIVER"
              disabled={busy !== null}
            />

            <div className="auth-form-actions">
              <Button
                variant="danger"
                icon={<TriangleAlert size={16} />}
                disabled={!canDeactivate || busy !== null}
                onClick={() => setConfirmOpen(true)}
              >
                Désactiver mon compte
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleDeactivate()}
        title="Désactiver définitivement le compte ?"
        message="Toutes vos données seront désactivées et vous serez déconnecté immédiatement. Cette action ne peut pas être annulée."
        confirmLabel="Désactiver"
        danger
        loading={busy === 'delete'}
      />
    </div>
  )
}
