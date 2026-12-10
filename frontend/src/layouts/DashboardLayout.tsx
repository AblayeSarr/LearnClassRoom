import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useAuth } from '../contexts/useAuth'
import { getRoleLabel } from '../router/role'
import { Sidebar } from '../components/layout/Sidebar'
import { ThemeToggle } from '../components/layout/ThemeToggle'
import { getInitials } from '../utils/initials'

const TITLES: Record<string, string> = {
  '/admin': 'Administration',
  '/admin/users': 'Utilisateurs',
  '/admin/courses': 'Formations',
  '/teacher': 'Espace enseignant',
  '/teacher/courses': 'Mes formations',
  '/teacher/lives': 'Mes lives',
  '/learner': 'Mon tableau de bord',
  '/my-courses': 'Mes cours',
  '/learner/lives': 'Lives de mes cours',
}

export function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  const title = TITLES[location.pathname] ?? 'LearnClassRoom'

  return (
    <div className={`dash-shell ${open ? 'is-sidebar-open' : ''}`}>
      <button
        type="button"
        className="dash-overlay"
        onClick={() => setOpen(false)}
        aria-label="Fermer le menu"
      />
      <Sidebar onNavigate={() => setOpen(false)} />
      <div className="dash-main">
        <header className="dash-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="dash-menu-toggle"
              onClick={() => setOpen((value) => !value)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>
            <div className="dash-topbar__title">
              {title}
              <span>{user ? `Espace ${getRoleLabel(user.role).toLowerCase()}` : ''}</span>
            </div>
          </div>
          <div className="dash-topbar__actions">
            <ThemeToggle />
            {user && <span className="avatar">{getInitials(user.name)}</span>}
          </div>
        </header>
        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
