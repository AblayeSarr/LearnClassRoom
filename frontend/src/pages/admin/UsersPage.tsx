import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Eye, RefreshCw, Search, ShieldOff, Trash2, UserPlus } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
} from '../../components/ui'
import { useAuth } from '../../contexts/useAuth'
import { getInitials } from '../../utils/initials'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../hooks/useToast'
import type { Pagination as PaginationMeta } from '../../entities/api'
import type { CreateUserInput, SecurityEvent, User, UserRole } from '../../entities/user'
import { toErrorMessage } from '../../services/apiClient'
import {
  createUser,
  deleteUser,
  getUserSecurityEvents,
  getUsers,
  revokeUserSessions,
  updateUserActive,
  updateUserRole,
} from '../../services/user.service'
import './UsersPage.css'

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'teacher', label: 'Enseignant' },
  { value: 'learner', label: 'Apprenant' },
]

const ROLE_FILTER_OPTIONS = [{ value: '', label: 'Tous les rôles' }, ...ROLE_OPTIONS]
const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'active', label: 'Actifs' },
  { value: 'inactive', label: 'Inactifs' },
]

const DEFAULT_CREATE: CreateUserInput = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  role: 'learner',
  is_active: true,
  email_verified: false,
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}


export function UsersPage() {
  const { user: currentUser } = useAuth()
  const toast = useToast()

  const [users, setUsers] = useState<User[]>([])
  const [pagination, setPagination] = useState<PaginationMeta | null>(null)
  const [page, setPage] = useState(1)
  const [perPage] = useState(10)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 350)
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [createInput, setCreateInput] = useState<CreateUserInput>(DEFAULT_CREATE)
  const [creating, setCreating] = useState(false)

  const [activityUser, setActivityUser] = useState<User | null>(null)
  const [events, setEvents] = useState<SecurityEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(false)

  const [revokeTarget, setRevokeTarget] = useState<User | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({})

  const isSelf = useCallback((id: string) => currentUser?.id === id, [currentUser?.id])

  const setBusy = useCallback((id: string, value: boolean) => {
    setBusyIds((prev) => ({ ...prev, [id]: value }))
  }, [])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, roleFilter, statusFilter])

  const loadUsers = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getUsers(
        {
          page,
          perPage,
          search: debouncedSearch.trim() || undefined,
          role: roleFilter || undefined,
          is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
        },
        signal,
      )
      if (signal?.aborted) return
      setUsers(result.users)
      setPagination(result.pagination)
    } catch (err) {
      if (signal?.aborted) return
      const message = toErrorMessage(err)
      setError(message)
      toast.error(message)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [page, perPage, debouncedSearch, roleFilter, statusFilter, toast])

  useEffect(() => {
    const controller = new AbortController()
    void loadUsers(controller.signal)
    return () => controller.abort()
  }, [loadUsers, reloadKey])

  const handleRetry = () => setReloadKey((k) => k + 1)

  const handleRoleChange = async (target: User, role: UserRole) => {
    if (role === target.role) return
    setBusy(target.id, true)
    try {
      const updated = await updateUserRole(target.id, role)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast.success(`Rôle de ${updated.name} mis à jour.`)
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setBusy(target.id, false)
    }
  }

  const handleToggleActive = async (target: User) => {
    setBusy(target.id, true)
    try {
      const updated = await updateUserActive(target.id, !target.is_active)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast.success(updated.is_active ? `${updated.name} est maintenant actif.` : `${updated.name} est maintenant inactif.`)
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setBusy(target.id, false)
    }
  }

  const handleRevoke = async () => {
    if (!revokeTarget) return
    setRevoking(true)
    try {
      await revokeUserSessions(revokeTarget.id)
      toast.success(`Sessions de ${revokeTarget.name} révoquées.`)
      setRevokeTarget(null)
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setRevoking(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const response = await deleteUser(deleteTarget.id)
      toast.success(response.message || `${deleteTarget.name} a été supprimé.`)
      setDeleteTarget(null)
      handleRetry()
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const openActivity = async (target: User) => {
    setActivityUser(target)
    setEvents([])
    setEventsLoading(true)
    try {
      const data = await getUserSecurityEvents(target.id)
      setEvents(data)
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setEventsLoading(false)
    }
  }

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (createInput.password !== createInput.password_confirmation) {
      toast.error('Les mots de passe ne correspondent pas.')
      return
    }
    setCreating(true)
    try {
      await createUser(createInput)
      toast.success('Utilisateur créé avec succès.')
      setCreateOpen(false)
      setCreateInput(DEFAULT_CREATE)
      setPage(1)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  const emptyMessage = useMemo(() => {
    if (debouncedSearch || roleFilter || statusFilter !== 'all') {
      return 'Aucun utilisateur ne correspond à vos filtres.'
    }
    return 'Aucun utilisateur à afficher.'
  }, [debouncedSearch, roleFilter, statusFilter])

  return (
    <div className="admin-users">
      <PageHeader
        eyebrow="Administration"
        title="Utilisateurs"
        description="Gérez les comptes, les rôles, l'accès et l'activité de sécurité."
        backTo="/dashboard"
        backLabel="Retour"
        actions={
          <Button icon={<UserPlus size={16} />} onClick={() => setCreateOpen(true)}>
            Créer un utilisateur
          </Button>
        }
      />

      {currentUser?.email_verified === false && (
        <div className="admin-users__notice">
          <Alert tone="warning" title="Email non vérifié">
            Votre compte administrateur n'est pas vérifié. Le serveur peut refuser l'accès à ces actions.
          </Alert>
        </div>
      )}

      <Card className="admin-users__toolbar-card">
        <div className="admin-users__toolbar">
          <div className="search-bar admin-users__search">
            <span className="search-bar__icon" aria-hidden="true"><Search size={17} /></span>
            <input
              className="input"
              type="search"
              placeholder="Rechercher par nom ou email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Rechercher un utilisateur"
            />
          </div>
          <Select
            aria-label="Filtrer par rôle"
            options={ROLE_FILTER_OPTIONS}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | '')}
            className="admin-users__filter"
          />
          <Select
            aria-label="Filtrer par statut"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="admin-users__filter"
          />
          <Button variant="ghost" icon={<RefreshCw size={16} />} onClick={handleRetry} aria-label="Rafraîchir">
            Actualiser
          </Button>
        </div>
      </Card>

      {error && (
        <Card className="admin-users__error">
          <Alert tone="error">{error}</Alert>
          <Button variant="outline" onClick={handleRetry}>Réessayer</Button>
        </Card>
      )}

      <Card padding="none" className="admin-users__table-card">
        {loading ? (
          <div className="admin-users__loading">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={56} />
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyState title="Aucun utilisateur" description={emptyMessage} />
        ) : (
          <div className="table-wrapper">
            <table className="table admin-users__table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Créé le</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const self = isSelf(u.id)
                  const busy = Boolean(busyIds[u.id])
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="admin-users__user-cell">
                          <span className="avatar admin-users__avatar">{getInitials(u.name)}</span>
                          <div className="admin-users__user-meta">
                            <div className="admin-users__name">{u.name}</div>
                            <div className="admin-users__email">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="admin-users__role-cell">
                          <select
                            className="select admin-users__role-select"
                            value={u.role}
                            disabled={self || busy}
                            onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                            aria-label={`Rôle de ${u.name}`}
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                          {self && <span className="admin-users__hint">Vous</span>}
                        </div>
                      </td>
                      <td>
                        <div className="admin-users__badges">
                          <Badge tone={u.is_active ? 'success' : 'danger'} dot>
                            {u.is_active ? 'Actif' : 'Inactif'}
                          </Badge>
                          <Badge tone={u.email_verified ? 'info' : 'warning'}>
                            {u.email_verified ? 'Vérifié' : 'Non vérifié'}
                          </Badge>
                        </div>
                      </td>
                      <td className="admin-users__date">{formatDate(u.created_at)}</td>
                      <td>
                        <div className="admin-users__actions">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={self || busy}
                            loading={busy}
                            onClick={() => void handleToggleActive(u)}
                          >
                            {u.is_active ? 'Désactiver' : 'Activer'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<ShieldOff size={15} />}
                            disabled={busy}
                            onClick={() => setRevokeTarget(u)}
                          >
                            Révoquer
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Eye size={15} />}
                            onClick={() => void openActivity(u)}
                          >
                            Activité
                          </Button>
                          {u.role === 'learner' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Trash2 size={15} />}
                              disabled={busy}
                              onClick={() => setDeleteTarget(u)}
                            >
                              Supprimer
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.total_pages > 1 && (
          <div className="admin-users__pagination">
            <Pagination
              page={pagination.page}
              totalPages={pagination.total_pages}
              total={pagination.total}
              perPage={pagination.per_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => { if (!creating) { setCreateOpen(false); setCreateInput(DEFAULT_CREATE) } }}
        title="Créer un utilisateur"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => { setCreateOpen(false); setCreateInput(DEFAULT_CREATE) }} disabled={creating}>
              Annuler
            </Button>
            <Button type="submit" form="admin-create-user-form" loading={creating}>
              Créer l'utilisateur
            </Button>
          </>
        }
      >
        <form id="admin-create-user-form" className="admin-users__form" onSubmit={handleCreate}>
          <div className="admin-users__form-grid">
            <Input label="Nom" value={createInput.name} onChange={(e) => setCreateInput((p) => ({ ...p, name: e.target.value }))} required />
            <Input label="Email" type="email" value={createInput.email} onChange={(e) => setCreateInput((p) => ({ ...p, email: e.target.value }))} required />
            <Input label="Mot de passe" type="password" value={createInput.password} onChange={(e) => setCreateInput((p) => ({ ...p, password: e.target.value }))} required minLength={8} />
            <Input label="Confirmer le mot de passe" type="password" value={createInput.password_confirmation} onChange={(e) => setCreateInput((p) => ({ ...p, password_confirmation: e.target.value }))} required minLength={8} />
            <Select
              label="Rôle"
              options={ROLE_OPTIONS}
              value={createInput.role}
              onChange={(e) => setCreateInput((p) => ({ ...p, role: e.target.value as UserRole }))}
            />
            <Select
              label="Compte actif"
              options={[{ value: 'true', label: 'Actif' }, { value: 'false', label: 'Inactif' }]}
              value={String(createInput.is_active)}
              onChange={(e) => setCreateInput((p) => ({ ...p, is_active: e.target.value === 'true' }))}
            />
          </div>
          <label className="admin-users__checkbox">
            <input
              type="checkbox"
              checked={createInput.email_verified}
              onChange={(e) => setCreateInput((p) => ({ ...p, email_verified: e.target.checked }))}
            />
            <span>Email vérifié</span>
          </label>
        </form>
      </Modal>

      <Modal
        open={activityUser !== null}
        onClose={() => { setActivityUser(null); setEvents([]) }}
        title={activityUser ? `Activité — ${activityUser.name}` : 'Activité'}
        size="lg"
      >
        {eventsLoading ? (
          <div className="admin-users__loading">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={48} />)}
          </div>
        ) : events.length === 0 ? (
          <EmptyState title="Aucune activité" description="Aucun événement de sécurité pour cet utilisateur." />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Statut</th>
                  <th>IP</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td><span className="admin-users__event-type">{ev.type}</span></td>
                    <td><Badge tone={ev.status === 'success' ? 'success' : ev.status === 'failure' ? 'danger' : 'neutral'}>{ev.status}</Badge></td>
                    <td>{ev.ip_address ?? '—'}</td>
                    <td>{formatDate(ev.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={revokeTarget !== null}
        onClose={() => { if (!revoking) setRevokeTarget(null) }}
        onConfirm={() => void handleRevoke()}
        title="Révoquer les sessions"
        message={revokeTarget ? `Révoquer toutes les sessions actives de ${revokeTarget.name} ? L'utilisateur devra se reconnecter.` : ''}
        confirmLabel="Révoquer"
        danger
        loading={revoking}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        onConfirm={() => void handleDelete()}
        title="Supprimer l'apprenant"
        message={deleteTarget ? `Supprimer définitivement ${deleteTarget.name} ? Ses inscriptions et ses données seront effacées.` : ''}
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />
    </div>
  )
}
