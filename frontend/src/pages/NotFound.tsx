import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Home, SearchX } from 'lucide-react'
import { Badge, Card } from '../components/ui'
import './NotFound.css'

export function NotFound() {
  return (
    <div className="notfound-page">
      <span className="notfound-page__orb" aria-hidden="true" />
      <div className="container notfound-page__inner">
        <Badge tone="warning" className="notfound-page__badge">
          <SearchX size={14} /> Page introuvable
        </Badge>
        <div className="notfound-page__code" aria-hidden="true">
          <span>4</span>
          <span className="notfound-page__zero"><Compass size={54} /></span>
          <span>4</span>
        </div>
        <h1>Cette page a pris un autre chemin.</h1>
        <p>
          La page que vous cherchez n'existe pas, a été déplacée ou n'est plus disponible.
          Reprenez votre parcours depuis l'accueil ou explorez le catalogue.
        </p>
        <div className="notfound-page__actions">
          <Link to="/" className="btn btn--primary btn--lg">
            <Home size={18} /> Retour à l'accueil
          </Link>
          <Link to="/courses" className="btn btn--outline btn--lg">
            Explorer les cours <ArrowRight size={18} />
          </Link>
        </div>
        <Card padding="md" className="notfound-page__hint">
          <span className="notfound-page__hint-icon" aria-hidden="true"><Compass size={20} /></span>
          <span>
            <strong>Astuce :</strong> utilisez la recherche du catalogue pour trouver un cours
            en quelques secondes.
          </span>
        </Card>
      </div>
    </div>
  )
}
