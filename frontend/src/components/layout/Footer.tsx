import { Link } from 'react-router-dom'
import { DoodleChat, DoodleGlobe, DoodleMail, DoodleShare } from '../../assets/icons'
import { Brand } from './Brand'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>
              La plateforme qui rend l'apprentissage accessible, structuré et vraiment
              engageant. Apprenez à votre rythme, avec des cours conçus par des experts.
            </p>
            <div className="social-links">
              <a href="https://facebook.com" className="social-link" aria-label="Facebook" target="_blank" rel="noreferrer">
                <DoodleGlobe size={20} />
              </a>
              <a href="https://twitter.com" className="social-link" aria-label="Twitter" target="_blank" rel="noreferrer">
                <DoodleChat size={20} />
              </a>
              <a href="https://instagram.com" className="social-link" aria-label="Instagram" target="_blank" rel="noreferrer">
                <DoodleShare size={20} />
              </a>
              <a href="https://linkedin.com" className="social-link" aria-label="LinkedIn" target="_blank" rel="noreferrer">
                <DoodleMail size={20} />
              </a>
            </div>
          </div>
          <div className="footer-col">
            <h4>Plateforme</h4>
            <ul>
              <li><Link to="/">Accueil</Link></li>
              <li><Link to="/courses">Catalogue</Link></li>
              <li><Link to="/about">À propos</Link></li>
              <li><Link to="/register">Créer un compte</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Thématiques</h4>
            <ul>
              <li><Link to="/courses?search=développement">Développement</Link></li>
              <li><Link to="/courses?search=design">Design</Link></li>
              <li><Link to="/courses?search=data">Data & IA</Link></li>
              <li><Link to="/courses?search=business">Business</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Compte</h4>
            <ul>
              <li><Link to="/login">Connexion</Link></li>
              <li><Link to="/forgot-password">Mot de passe oublié</Link></li>
              <li><Link to="/profile">Mon profil</Link></li>
              <li><Link to="/sessions">Mes sessions</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} LearnClassRoom. Tous droits réservés.</span>
          <span>Conçu pour apprendre, simple et moderne.</span>
        </div>
      </div>
    </footer>
  )
}
