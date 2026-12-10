import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  DoodleArrowCurve,
  DoodleBook,
  DoodleCode,
  DoodleCompass,
  DoodleDatabase,
  DoodleLayers,
  DoodleLightbulb,
  DoodleLogo,
  DoodlePalette,
  DoodlePlay,
  DoodleTarget,
  DoodleTrending,
  DoodleUnderline,
} from '../../assets/icons'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Skeleton,
  StatCard,
} from '../../components/ui'
import type { Course, CourseLevel } from '../../entities/course'
import { getCourses } from '../../services/course.service'
import './Home.css'

const LEVEL_LABELS: Record<CourseLevel, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
}

const LEVEL_TONES: Record<CourseLevel, 'success' | 'warning' | 'danger'> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
}

const STEPS: Array<{ title: string; description: string; icon: ReactNode }> = [
  {
    title: 'Créez votre espace',
    description: 'Un profil en quelques secondes pour retrouver vos cours et votre progression.',
    icon: <DoodlePlay size={28} />,
  },
  {
    title: 'Choisissez votre parcours',
    description: 'Explorez le catalogue, filtrez par niveau et trouvez le cours qui vous ressemble.',
    icon: <DoodleCompass size={28} />,
  },
  {
    title: 'Progressez à votre rythme',
    description: 'Suivez chaque leçon, cochez vos réussites et mesurez votre avancement.',
    icon: <DoodleTarget size={28} />,
  },
]

const CATEGORIES: Array<{ label: string; search: string; icon: ReactNode }> = [
  { label: 'Développement web', search: 'développement', icon: <DoodleCode size={26} /> },
  { label: 'Data & IA', search: 'data', icon: <DoodleDatabase size={26} /> },
  { label: 'Design & UX', search: 'design', icon: <DoodlePalette size={26} /> },
  { label: 'Productivité', search: 'productivité', icon: <DoodleLightbulb size={26} /> },
]

function estimatedHours(course: Course): number {
  const seed = course.id.split('').reduce((total, char) => total + char.charCodeAt(0), 0)
  return 3 + (seed % 10)
}

function publishedLabel(value: string | null): string {
  if (!value) return 'Nouveau'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Nouveau'
  return new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' }).format(date)
}

function FeaturedCourseCard({ course }: { course: Course }) {
  return (
    <Link to={`/courses/${course.id}`} className="home-course-link">
      <Card hover padding="lg" className="home-course">
        <div className="home-course__top">
          <span className="home-course__icon" aria-hidden="true">
            <DoodleBook size={26} />
          </span>
          <Badge tone={LEVEL_TONES[course.level]}>{LEVEL_LABELS[course.level]}</Badge>
        </div>
        <h3 className="home-course__title">{course.title}</h3>
        <p className="home-course__description">
          {course.description ?? 'Un parcours clair et concret pour progresser à votre rythme.'}
        </p>
        <div className="home-course__meta">
          <span>
            <Clock3 size={15} /> {estimatedHours(course)} h de contenu
          </span>
          <span>
            <CalendarDays size={15} /> {publishedLabel(course.published_at)}
          </span>
        </div>
        <span className="home-course__link">
          Découvrir le cours <ArrowRight size={16} />
        </span>
      </Card>
    </Link>
  )
}

export function Home() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState<Course[]>([])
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

      getCourses({ page: 1, perPage: 3 }, controller.signal)
        .then((result) => {
          if (active) setCourses(result.courses ?? [])
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setError(reason instanceof Error ? reason.message : 'Impossible de charger les cours.')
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

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/courses?search=${encodeURIComponent(term)}` : '/courses')
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <span className="home-hero__orb home-hero__orb--one" aria-hidden="true" />
        <span className="home-hero__orb home-hero__orb--two" aria-hidden="true" />
        <span className="home-hero__grid" aria-hidden="true" />
        <div className="container home-hero__inner">
          <div className="home-hero__content">
            <Badge tone="info" className="home-hero__badge">
              <Sparkles size={14} /> Une nouvelle façon d'apprendre
            </Badge>
            <h1 className="home-hero__title">
              Donnez de l'élan à <span>votre apprentissage.</span>
            </h1>
            <span className="home-hero__hand-underline" aria-hidden="true">
              <DoodleUnderline />
            </span>
            <p className="home-hero__description">
              Des cours clairs, des parcours structurés et un suivi de progression pensé pour
              transformer votre curiosité en compétences durables.
            </p>
            <form className="home-hero__search" onSubmit={handleSearch} role="search">
              <Input
                type="search"
                name="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Quel sujet souhaitez-vous explorer ?"
                aria-label="Rechercher un cours"
                icon={<Search size={18} />}
                wrapperClassName="home-hero__search-field"
              />
              <Button type="submit" size="lg" icon={<ArrowRight size={18} />}>
                Rechercher
              </Button>
            </form>
            <div className="home-hero__proof">
              <span><Users size={16} /> 25 000+ apprenants</span>
              <span><CheckCircle2 size={16} /> Accès à vie aux cours</span>
            </div>
            <span className="home-hero__doodle-note" aria-hidden="true">
              Un clic suffit <DoodleArrowCurve size={26} />
            </span>
          </div>

          <div className="home-hero__visual" aria-hidden="true">
            <div className="home-hero__visual-head">
              <span className="home-hero__visual-icon"><DoodleLayers size={24} /></span>
              <span>Votre parcours</span>
              <Badge tone="success" dot>En cours</Badge>
            </div>
            <div className="home-hero__visual-card">
              <span className="home-hero__visual-label">Module 3 · Les fondamentaux</span>
              <strong>Construire votre premier projet</strong>
              <div className="home-hero__visual-track">
                <span />
              </div>
              <span className="home-hero__visual-caption">6 leçons · 4 terminées</span>
            </div>
            <div className="home-hero__visual-row">
              <span><DoodleBook size={18} /> 12 cours disponibles</span>
              <span><DoodleTrending size={18} /> +32 % cette semaine</span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-stats">
        <div className="container home-stats__grid">
          <StatCard
            label="Cours en catalogue"
            value="120+"
            hint="Des parcours mis à jour régulièrement"
            icon={<DoodleLogo size={26} />}
          />
          <StatCard
            label="Apprenants actifs"
            value="25 k"
            hint="Une communauté qui progresse ensemble"
            tone="info"
            icon={<Users size={22} />}
          />
          <StatCard
            label="Satisfaction"
            value="4,9/5"
            hint="Des contenus pensés pour la pratique"
            tone="success"
            icon={<DoodleTrending size={26} />}
          />
        </div>
      </section>

      <section className="home-featured container" id="cours">
        <div className="home-section-head">
          <div>
            <span className="home-section-head__eyebrow">Sélection de la semaine</span>
            <h2>Cours à la une</h2>
            <p>Commencez par les parcours les plus appréciés de la communauté.</p>
          </div>
          <Link to="/courses" className="home-section-head__link">
            Voir tout le catalogue <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="home-featured__grid">
            {[0, 1, 2].map((item) => (
              <div className="home-course-skeleton" key={item}>
                <Skeleton width={44} height={44} circle />
                <Skeleton width="70%" height={22} />
                <Skeleton width="100%" height={14} />
                <Skeleton width="85%" height={14} />
                <Skeleton width="55%" height={14} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="home-state">
            <Alert tone="error" title="Chargement impossible">
              {error}
            </Alert>
            <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              Réessayer
            </Button>
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<DoodleBook size={36} />}
            title="Aucun cours à afficher"
            description="Le catalogue se remplit bientôt. Explorez dès maintenant tous les parcours disponibles."
            action={
              <Link to="/courses" className="btn btn--primary">
                Explorer le catalogue
              </Link>
            }
          />
        ) : (
          <div className="home-featured__grid">
            {courses.map((course) => (
              <FeaturedCourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      <section className="home-steps">
        <div className="container">
          <div className="home-section-head home-section-head--center">
            <div>
              <span className="home-section-head__eyebrow">Simple et efficace</span>
              <h2>Comment ça marche ?</h2>
              <p>Trois étapes pour passer de l'idée à la compétence.</p>
            </div>
          </div>
          <div className="home-steps__grid">
            {STEPS.map((step, index) => (
              <Card key={step.title} padding="lg" className="home-step">
                <span className="home-step__number">0{index + 1}</span>
                <span className="home-step__icon" aria-hidden="true">{step.icon}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="home-categories container">
        <div className="home-section-head">
          <div>
            <span className="home-section-head__eyebrow">Explorez par thème</span>
            <h2>Trouvez votre voie</h2>
            <p>Des univers variés pour répondre à toutes les envies d'apprendre.</p>
          </div>
        </div>
        <div className="home-categories__grid">
          {CATEGORIES.map((category) => (
            <Link
              key={category.label}
              to={`/courses?search=${encodeURIComponent(category.search)}`}
              className="home-category"
            >
              <span className="home-category__icon" aria-hidden="true">{category.icon}</span>
              <strong>{category.label}</strong>
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      </section>

      <section className="home-cta">
        <div className="container home-cta__inner">
          <div>
            <Badge tone="primary" className="home-cta__badge">
              <Sparkles size={14} /> Prêt à commencer ?
            </Badge>
            <h2>Votre prochaine compétence commence ici.</h2>
            <p>Rejoignez une plateforme conçue pour apprendre avec plaisir et avancer concrètement.</p>
          </div>
          <div className="home-cta__actions">
            <Link to="/register" className="btn btn--primary btn--lg" style={{ color: '#e5e7eb' }}>
              Créer mon compte <ArrowRight size={18} />
            </Link>
            <Link to="/courses" className="btn btn--outline btn--lg">
              Parcourir les cours
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
