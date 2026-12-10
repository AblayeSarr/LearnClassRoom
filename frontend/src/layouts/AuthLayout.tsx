import { Outlet } from 'react-router-dom'
import { DoodleBook, DoodleLogo, DoodleSparkles } from '../assets/icons'
import { Brand } from '../components/layout/Brand'

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <section className="auth-visual">
        <div className="auth-visual__inner">
          <Brand light />
          <h2>Votre espace d'apprentissage commence ici.</h2>
          <p>
            Des cours structurés, un suivi de progression clair et une expérience pensée
            pour progresser chaque jour.
          </p>
          <div className="auth-feature">
            <span className="auth-feature__icon"><DoodleBook size={24} /></span>
            <div>
              <strong>Des cours complets</strong>
              <span>Modules, leçons et ressources au même endroit</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon"><DoodleLogo size={24} /></span>
            <div>
              <strong>Une progression visible</strong>
              <span>Suivez chaque leçon terminée en temps réel</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon"><DoodleSparkles size={24} /></span>
            <div>
              <strong>Une interface moderne</strong>
              <span>Simple, rapide et agréable à utiliser</span>
            </div>
          </div>
        </div>
      </section>
      <section className="auth-panel">
        <Outlet />
      </section>
    </div>
  )
}
