import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Layers3,
  LayoutTemplate,
  Route,
  Server,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Skeleton,
} from '../../components/ui'
import type { LearningPath } from '../../entities/learning-path'
import type { CourseTrack } from '../../entities/course'
import { getLearningPaths } from '../../services/learning-path.service'
import './LearningPaths.css'

const TRACK_ICONS: Record<CourseTrack, typeof LayoutTemplate> = {
  frontend: LayoutTemplate,
  backend: Server,
  fullstack: Layers3,
  mobile: Smartphone,
}

const TRACK_TONES: Record<
  CourseTrack,
  'info' | 'success' | 'warning' | 'danger'
> = {
  frontend: 'info',
  backend: 'success',
  fullstack: 'warning',
  mobile: 'danger',
}

function PathCard({ path }: { path: LearningPath }) {
  const Icon = TRACK_ICONS[path.slug] ?? Route

  return (
    <Card hover padding="lg" className="path-card">
      <div className="path-card__head">
        <span className="path-card__icon" aria-hidden="true">
          <Icon size={24} />
        </span>
        <Badge tone={TRACK_TONES[path.slug]}>
          {path.courses.length} formation{path.courses.length > 1 ? 's' : ''}
        </Badge>
      </div>

      <h3>{path.title}</h3>
      <p className="path-card__description">
        {path.description ??
          'Un parcours structuré pour acquérir les compétences du métier.'}
      </p>

      <div className="path-card__techs">
        {path.technologies.slice(0, 6).map((technology) => (
          <Badge key={technology} tone="neutral">
            {technology}
          </Badge>
        ))}
      </div>

      <ul className="path-card__skills">
        {path.skills.slice(0, 3).map((skill) => (
          <li key={skill}>
            <GraduationCap size={15} aria-hidden="true" /> {skill}
          </li>
        ))}
      </ul>

      <Link to={`/paths/${path.slug}`} className="path-card__link">
        Découvrir le parcours <ArrowRight size={16} />
      </Link>
    </Card>
  )
}

export function LearningPaths() {
  const [paths, setPaths] = useState<LearningPath[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    queueMicrotask(() => {
      if (!active) return

      setLoading(true)
      setError(null)

      getLearningPaths(controller.signal)
        .then((result) => {
          if (active) setPaths(result)
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setError(
              reason instanceof Error
                ? reason.message
                : 'Impossible de charger les parcours.',
            )
            setPaths([])
          }
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey])

  return (
    <div className="paths-page">
      <section className="paths-hero">
        <span className="paths-hero__orb" aria-hidden="true" />
        <div className="container paths-hero__inner">
          <Badge tone="info" className="paths-hero__badge">
            <Sparkles size={14} /> Parcours métiers
          </Badge>
          <h1>Choisissez votre métier, suivez le parcours.</h1>
          <p>
            Frontend, Backend ou Full Stack : découvrez les formations
            recommandées dans un ordre logique, avec les compétences et
            objectifs à atteindre.
          </p>
          <div className="paths-hero__actions">
            <Link to="/courses" className="btn btn--primary btn--lg">
              Explorer le catalogue <ArrowRight size={18} />
            </Link>
            <span className="paths-hero__note">
              <Route size={16} /> {paths.length > 0 ? `${paths.length} parcours métiers` : 'Parcours métiers'} · formations recommandées
            </span>
          </div>
        </div>
      </section>

      <div className="container paths-content">
        <div className="paths-content__head">
          <div>
            <span className="paths-content__eyebrow">Parcours de formation</span>
            <h2>Quel développeur voulez-vous devenir ?</h2>
            <p>
              Chaque parcours précise les prérequis, les compétences visées et
              les technologies enseignées.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="paths-grid">
            {[0, 1, 2].map((item) => (
              <Card key={item} padding="lg" className="path-skeleton">
                <Skeleton width={48} height={48} circle />
                <Skeleton width="65%" height={24} />
                <Skeleton height={14} />
                <Skeleton width="90%" height={14} />
                <Skeleton width="50%" height={14} />
              </Card>
            ))}
          </div>
        ) : error ? (
          <div className="paths-state">
            <Alert tone="error" title="Impossible de charger les parcours">
              {error}
            </Alert>
            <Button
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Réessayer
            </Button>
          </div>
        ) : paths.length === 0 ? (
          <div className="paths-state">
            <Alert tone="info" title="Aucun parcours disponible">
              Les parcours seront bientôt publiés.
            </Alert>
            <Link to="/courses" className="btn btn--primary">
              <BookOpen size={16} /> Voir le catalogue
            </Link>
          </div>
        ) : (
          <div className="paths-grid">
            {paths.map((path) => (
              <PathCard key={path.id} path={path} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
