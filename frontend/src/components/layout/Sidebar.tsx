import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import {
  DoodleBook,
  DoodleDashboard,
  DoodleLightbulb,
  DoodleRadio,
  DoodleSettings,
  DoodleShield,
  DoodleTarget,
  DoodleUser,
  DoodleUsers,
} from '../../assets/icons'
import type { UserRole } from '../../entities/user'
import { useAuth } from '../../contexts/useAuth'
import { getRoleLabel } from '../../router/role'
import { useToast } from '../../hooks/useToast'
import { toErrorMessage } from '../../services/apiClient'
import { Brand } from './Brand'
import { getInitials } from '../../utils/initials'

interface NavItem {
  to: string
  label: string
  icon: ReactNode
}

const ITEMS: Record<UserRole, NavItem[]> = {
  admin: [
    { to: '/admin', label: 'Vue d’ensemble', icon: <DoodleDashboard size={19} /> },
    { to: '/admin/users', label: 'Utilisateurs', icon: <DoodleUsers size={19} /> },
    { to: '/admin/courses', label: 'Formations', icon: <DoodleBook size={19} /> },
    { to: '/admin/questions', label: 'Banque de questions', icon: <DoodleLightbulb size={19} /> },
    { to: '/admin/lives/ended', label: 'Lives terminés', icon: <DoodleRadio size={19} /> },
    { to: '/profile', label: 'Mon profil', icon: <DoodleUser size={19} /> },
  ],
  teacher: [
    { to: '/teacher', label: 'Vue d’ensemble', icon: <DoodleDashboard size={19} /> },
    { to: '/teacher/courses', label: 'Mes formations', icon: <DoodleBook size={19} /> },
    { to: '/teacher/questions', label: 'Banque de questions', icon: <DoodleLightbulb size={19} /> },
    { to: '/teacher/lives', label: 'Mes lives', icon: <DoodleRadio size={19} /> },
    { to: '/teacher/lives/ended', label: 'Lives terminés', icon: <DoodleRadio size={19} /> },
    { to: '/profile', label: 'Mon profil', icon: <DoodleUser size={19} /> },
  ],
  learner: [
    { to: '/learner', label: 'Vue d’ensemble', icon: <DoodleDashboard size={19} /> },
    { to: '/my-courses', label: 'Mes cours', icon: <DoodleBook size={19} /> },
    { to: '/learner/quizzes', label: 'Quiz et résultats', icon: <DoodleTarget size={19} /> },
    { to: '/learner/lives', label: 'Lives', icon: <DoodleRadio size={19} /> },
    { to: '/learner/lives/ended', label: 'Lives terminés', icon: <DoodleRadio size={19} /> },
    { to: '/courses', label: 'Catalogue', icon: <DoodleBook size={19} /> },
    { to: '/profile', label: 'Mon profil', icon: <DoodleUser size={19} /> },
  ],
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  if (!user) return null

  async function handleLogout() {
    try {
      await logout()
      navigate('/')
    } catch (error) {
      toast.error(toErrorMessage(error))
    }
  }

  return (
    <aside className="dash-sidebar">
      <div className="dash-sidebar__brand">
        <Brand light />
      </div>

      <nav className="dash-sidebar__nav" aria-label="Navigation de l'espace">
        <span className="dash-nav-section">Espace {getRoleLabel(user.role)}</span>
        {ITEMS[user.role].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={
              item.to === '/admin' ||
              item.to === '/teacher' ||
              item.to === '/learner' ||
              item.to === '/teacher/lives' ||
              item.to === '/learner/lives'
            }
            className={({ isActive }) =>
              `dash-nav-link ${isActive ? 'dash-nav-link--active' : ''}`
            }
            onClick={onNavigate}
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}

        <span className="dash-nav-section">Compte</span>
        <NavLink to="/sessions" className="dash-nav-link" onClick={onNavigate}>
          <DoodleShield size={19} />
          Sécurité
        </NavLink>
        <NavLink to="/settings" className="dash-nav-link" onClick={onNavigate}>
          <DoodleSettings size={19} />
          Paramètres
        </NavLink>
      </nav>

      <div className="dash-sidebar__user">
        <span className="avatar">{getInitials(user.name)}</span>
        <div>
          <strong>{user.name}</strong>
          <span>{getRoleLabel(user.role)}</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn--ghost btn--sm"
          style={{ marginLeft: 'auto', color: 'rgba(255,255,255,.7)' }}
          aria-label="Se déconnecter"
          title="Se déconnecter"
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  )
}
