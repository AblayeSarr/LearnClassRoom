import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Check, KeyRound, Monitor, ShieldCheck } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { useToast } from '../../hooks/useToast'
import { authService } from '../../services/auth.service'
import { toErrorMessage } from '../../services/apiClient'
import { getRoleLabel } from '../../router/role'
import { getInitials } from '../../utils/initials'
import './auth-pages.css'

function formatDate(value: string | null): string {
  if (!value) return 'Non renseigné'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date invalide'

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="auth-meta-item">
      <span className="auth-meta-label">{label}</span>
      <span className="auth-meta-value">{value}</span>
    </div>
  )
}

export function Profile() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const userName = user?.name ?? ''
  const [name, setName] = useState(userName)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(userName)
  }, [userName])

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/profile' }} />
  }

  const initials = getInitials(user.name)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const nextName = name.trim()

    if (nextName.length < 2) {
      setError('Votre nom doit contenir au moins 2 caractères.')
      return
    }

    if (nextName === user?.name) {
      toast.info('Aucune modification à enregistrer.')
      return
    }

    setSaving(true)

    try {
      const updated = await authService.updateProfile(nextName)
      updateUser(updated)
      toast.success('Votre profil a été mis à jour.')
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-account">
      <PageHeader
        eyebrow="Mon compte"
        title="Mon profil"
        description="Consultez vos informations personnelles et gérez votre sécurité."
        backTo="/dashboard"
        backLabel="Retour au tableau de bord"
        actions={
          <>
            <Link to="/sessions" className="btn btn--outline btn--sm">
              <Monitor size={16} /> Sessions
            </Link>
            <Link to="/settings" className="btn btn--primary btn--sm">
              <KeyRound size={16} /> Paramètres
            </Link>
          </>
        }
      />

      <div className="auth-account__grid">
        <Card className="auth-glass auth-profile-card" padding="lg">
          <div className="auth-profile-head">
            <span className="auth-avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <h2 className="auth-profile-name">{user.name}</h2>
              <div className="auth-profile-badges">
                <Badge tone="primary" dot>
                  {getRoleLabel(user.role)}
                </Badge>
                <Badge tone={user.is_active ? 'success' : 'danger'} dot>
                  {user.is_active ? 'Compte actif' : 'Compte désactivé'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="auth-meta-grid">
            <MetaItem label="Adresse e-mail" value={user.email} />
            <MetaItem
              label="E-mail vérifié"
              value={user.email_verified ? 'Oui' : 'Non'}
            />
            <MetaItem label="Dernière connexion" value={formatDate(user.last_login_at)} />
            <MetaItem
              label="Vérifié le"
              value={formatDate(user.email_verified_at)}
            />
            <MetaItem label="Inscrit le" value={formatDate(user.created_at)} />
            <MetaItem label="Mis à jour le" value={formatDate(user.updated_at)} />
          </div>

          {!user.email_verified && (
            <div className="auth-profile-footer">
              <Alert tone="warning">
                Votre adresse e-mail n'est pas encore vérifiée.
              </Alert>
              <Link to="/verify-email" className="auth-inline-link">
                Renvoyer le lien de vérification
              </Link>
            </div>
          )}
        </Card>

        <Card className="auth-glass" padding="lg">
          <div className="auth-section__head">
            <div>
              <h2 className="auth-section__title">Modifier mon nom</h2>
              <p className="auth-section__hint">
                Ce nom est affiché sur votre espace et vos cours.
              </p>
            </div>
          </div>

          <form className="auth-form-grid" onSubmit={handleSubmit} noValidate>
            {error && <Alert tone="error">{error}</Alert>}

            <Input
              label="Nom complet"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Votre nom complet"
              autoComplete="name"
              disabled={saving}
            />

            <div className="auth-form-actions">
              <Button
                type="submit"
                loading={saving}
                icon={saving ? undefined : <Check size={17} />}
              >
                Enregistrer
              </Button>
              <Button
                variant="ghost"
                disabled={saving}
                onClick={() => navigate('/settings')}
              >
                Sécurité du compte
              </Button>
            </div>
          </form>

          <div className="auth-divider">ou</div>

          <div className="auth-card__footer">
            <Link to="/sessions" className="auth-inline-link">
              <ShieldCheck size={16} /> Gérer mes sessions actives
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
