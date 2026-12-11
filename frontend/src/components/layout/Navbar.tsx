import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../../contexts/useAuth'
import { getRoleHomePath } from '../../router/role'
import { toErrorMessage } from '../../services/apiClient'
import { useToast } from '../../hooks/useToast'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'
import { getInitials } from '../../utils/initials'

const LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/paths', label: 'Parcours' },
  { to: '/courses', label: 'Catalogue' },
  { to: '/about', label: 'À propos' },
]

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()

  async function handleLogout() {
    try {
      await logout()
      toast.success('Vous êtes déconnecté.')
      navigate('/')
    } catch (error) {
      toast.error(toErrorMessage(error))
    }
  }

  return (
    <header className={`site-header ${open ? 'is-open' : ''}`}>
      <div className="container site-header__inner">
        <Link to="/" aria-label="Accueil LearnClassRoom">
          <Brand />
        </Link>

        <nav className="site-nav" aria-label="Navigation principale">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <ThemeToggle />
          {isAuthenticated && user ? (
            <Link to={getRoleHomePath(user.role)} className="user-chip">
              <span className="avatar">{getInitials(user.name)}</span>
              <span>{user.name.split(' ')[0]}</span>
            </Link>
          ) : (
            <div className="header-actions__guest">
              <Link to="/login" className="btn btn--ghost btn--sm">
                Connexion
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm">
                Commencer
              </Link>
            </div>
          )}
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mobile-nav" aria-label="Navigation mobile">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="site-nav__link"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {isAuthenticated && user ? (
            <>
              <Link
                to={getRoleHomePath(user.role)}
                className="site-nav__link"
                onClick={() => setOpen(false)}
              >
                Mon espace
              </Link>
              <button
                type="button"
                className="site-nav__link"
                onClick={() => {
                  setOpen(false)
                  void handleLogout()
                }}
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="site-nav__link"
                onClick={() => setOpen(false)}
              >
                Connexion
              </Link>
              <Link
                to="/register"
                className="site-nav__link mobile-nav__cta"
                onClick={() => setOpen(false)}
              >
                Créer un compte
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  )
}
