import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  Clock3,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Segmented,
  Select,
  Skeleton,
} from '../../components/ui'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import type { Pagination as PaginationData } from '../../entities/api'
import type { Course, CourseDomain, CourseLevel, CourseTrack } from '../../entities/course'
import { getCourses } from '../../services/course.service'
import './CoursesCatalog.css'

const PER_PAGE = 6

type LevelFilter = CourseLevel | 'all'
type TrackFilter = CourseTrack | 'all'
type DomainFilter = CourseDomain | 'all'

const DOMAIN_LABELS: Record<CourseDomain, string> = {
  web: 'Développement web',
  data: 'Data & IA',
  design: 'Design & UX',
  productivite: 'Productivité',
}

const LEVEL_OPTIONS: Array<{ value: LevelFilter; label: string }> = [
  { value: 'all', label: 'Tous' },
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

const TRACK_OPTIONS: Array<{ value: TrackFilter; label: string }> = [
  { value: 'all', label: 'Tous' },
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'fullstack', label: 'Full Stack' },
  { value: 'mobile', label: 'Mobile' },
]

const TECHNOLOGY_OPTIONS = [
  { value: '', label: 'Toutes les technologies' },
  { value: 'HTML', label: 'HTML' },
  { value: 'CSS', label: 'CSS' },
  { value: 'JavaScript', label: 'JavaScript' },
  { value: 'TypeScript', label: 'TypeScript' },
  { value: 'React', label: 'React' },
  { value: 'Next.js', label: 'Next.js' },
  { value: 'Vue', label: 'Vue' },
  { value: 'Node.js', label: 'Node.js' },
  { value: 'Express', label: 'Express' },
  { value: 'Python', label: 'Python' },
  { value: 'PHP', label: 'PHP' },
  { value: 'Laravel', label: 'Laravel' },
  { value: 'SQL', label: 'SQL' },
  { value: 'MySQL', label: 'MySQL' },
  { value: 'PostgreSQL', label: 'PostgreSQL' },
  { value: 'Dart', label: 'Dart' },
  { value: 'Flutter', label: 'Flutter' },
]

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

function isCourseLevel(value: string | null): value is CourseLevel {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced'
}

function isCourseTrack(value: string | null): value is CourseTrack {
  return value === 'frontend' || value === 'backend' || value === 'fullstack' || value === 'mobile'
}

function isCourseDomain(value: string | null): value is CourseDomain {
  return value === 'web' || value === 'data' || value === 'design' || value === 'productivite'
}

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

function CatalogCourseCard({ course }: { course: Course }) {
  return (
    <Link className="catalog-card-link" to={`/courses/${course.id}`}>
      <Card hover padding="lg" className="catalog-card">
        {course.image_url && (
          <img
            className="catalog-card__image"
            src={course.image_url}
            alt={`Image du cours ${course.title}`}
          />
        )}
        <div className="catalog-card__top">
          <span className="catalog-card__icon" aria-hidden="true"><BookOpen size={22} /></span>
          <Badge tone={LEVEL_TONES[course.level]}>{LEVEL_LABELS[course.level]}</Badge>
        </div>
        <h3 className="catalog-card__title">{course.title}</h3>
        <p className="catalog-card__description">
          {course.description ?? 'Un parcours structuré pour apprendre à votre rythme.'}
        </p>
        {course.technologies && course.technologies.length > 0 && (
          <div className="catalog-card__techs">
            {course.technologies.slice(0, 4).map((technology) => (
              <span key={technology}>{technology}</span>
            ))}
          </div>
        )}
        <div className="catalog-card__meta">
          <span><Clock3 size={15} /> {estimatedHours(course)} h de contenu</span>
          <span><CalendarDays size={15} /> {publishedLabel(course.published_at)}</span>
        </div>
        <span className="catalog-card__footer">Voir le cours <span aria-hidden="true">→</span></span>
      </Card>
    </Link>
  )
}

export function CoursesCatalog() {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchParam = searchParams.get('search') ?? ''
  const search = searchParam.trim()
  const levelParam = searchParams.get('level')
  const level: LevelFilter = isCourseLevel(levelParam) ? levelParam : 'all'
  const trackParam = searchParams.get('track')
  const track: TrackFilter = isCourseTrack(trackParam) ? trackParam : 'all'
  const domainParam = searchParams.get('domain')
  const domain: DomainFilter = isCourseDomain(domainParam) ? domainParam : 'all'
  const technology = searchParams.get('technology') ?? ''
  const requestedPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1

  const [input, setInput] = useState(searchParam)
  const [syncedSearchParam, setSyncedSearchParam] = useState(searchParam)

  if (syncedSearchParam !== searchParam) {
    setSyncedSearchParam(searchParam)
    setInput(searchParam)
  }

  const debouncedInput = useDebouncedValue(input, 350)
  const [courses, setCourses] = useState<Course[]>([])
  const [pagination, setPagination] = useState<PaginationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const normalized = debouncedInput.trim()

    setSearchParams((previous) => {
      const current = previous.get('search') ?? ''
      if (current.trim() === normalized) return previous

      const next = new URLSearchParams(previous)
      if (normalized) next.set('search', normalized)
      else next.delete('search')
      next.delete('page')
      return next
    }, { replace: true })
  }, [debouncedInput, setSearchParams])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    queueMicrotask(() => {
      if (!active) return

      setLoading(true)
      setError(null)

      getCourses(
        {
          page,
          perPage: PER_PAGE,
          search: search || undefined,
          level: level === 'all' ? undefined : level,
          track: track === 'all' ? undefined : track,
          technology: technology || undefined,
          domain: domain === 'all' ? undefined : domain,
        },
        controller.signal,
      )
        .then((result) => {
          if (!active) return
          setCourses(result.courses ?? [])
          setPagination(result.pagination ?? null)
        })
        .catch((reason: unknown) => {
          if (active && !controller.signal.aborted) {
            setError(reason instanceof Error ? reason.message : 'Impossible de charger les cours.')
            setCourses([])
            setPagination(null)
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
  }, [page, search, level, track, technology, domain, reloadKey])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = input.trim()
    setInput(term)

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (term) next.set('search', term)
      else next.delete('search')
      next.delete('page')
      return next
    })
  }

  function handleLevelChange(nextLevel: LevelFilter) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (nextLevel === 'all') next.delete('level')
      else next.set('level', nextLevel)
      next.delete('page')
      return next
    })
  }

  function handleTrackChange(nextTrack: TrackFilter) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (nextTrack === 'all') next.delete('track')
      else next.set('track', nextTrack)
      next.delete('page')
      return next
    })
  }

  function handleTechnologyChange(nextTechnology: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (nextTechnology) next.set('technology', nextTechnology)
      else next.delete('technology')
      next.delete('page')
      return next
    })
  }

  function handleDomainChange(nextDomain: DomainFilter) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (nextDomain === 'all') next.delete('domain')
      else next.set('domain', nextDomain)
      next.delete('page')
      return next
    })
  }

  function handlePageChange(nextPage: number) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('page', String(nextPage))
      return next
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="catalog-page">
      <section className="catalog-hero">
        <span className="catalog-hero__orb" aria-hidden="true" />
        <div className="container catalog-hero__inner">
          <Badge tone="info" className="catalog-hero__badge">
            <Sparkles size={14} /> Catalogue de formations
          </Badge>
          <h1>Explorez les cours qui vous feront progresser.</h1>
          <p>Des parcours clairs, animés par des enseignants, accessibles à votre rythme.</p>
          <form className="catalog-hero__search" onSubmit={handleSubmit} role="search">
            <Input
              type="search"
              name="search"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Rechercher un cours, un thème…"
              aria-label="Rechercher dans le catalogue"
              icon={<Search size={18} />}
              wrapperClassName="catalog-hero__search-field"
            />
            <Button type="submit">Rechercher</Button>
          </form>
        </div>
      </section>

      <div className="container catalog-content">
        <div className="catalog-toolbar">
          <div>
            <h2>{domain === 'all' ? 'Tous les cours' : DOMAIN_LABELS[domain]}</h2>
            <span className="catalog-toolbar__count">
              {loading ? 'Chargement…' : `${pagination?.total ?? 0} cours disponibles`}
            </span>
            {domain !== 'all' && (
              <Button variant="outline" size="sm" onClick={() => handleDomainChange('all')}>
                Tout le catalogue
              </Button>
            )}
          </div>
          <div className="catalog-filters">
            <span className="catalog-filters__label">
              <SlidersHorizontal size={16} /> Parcours
            </span>
            <Segmented
              options={TRACK_OPTIONS}
              value={track}
              onChange={handleTrackChange}
              label="Filtrer par parcours"
            />
            <Select
              options={TECHNOLOGY_OPTIONS}
              value={technology}
              onChange={(event) =>
                handleTechnologyChange(event.target.value)
              }
              aria-label="Filtrer par technologie"
              className="catalog-filters__select"
            />
            <span className="catalog-filters__label">
              <SlidersHorizontal size={16} /> Niveau
            </span>
            <Segmented
              options={LEVEL_OPTIONS}
              value={level}
              onChange={handleLevelChange}
              label="Filtrer par niveau"
            />
          </div>
        </div>

        {loading ? (
          <div className="catalog-grid">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div className="catalog-skeleton" key={item}>
                <Skeleton width={44} height={44} circle />
                <Skeleton width="75%" height={22} />
                <Skeleton width="100%" height={14} />
                <Skeleton width="90%" height={14} />
                <Skeleton width="55%" height={14} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="catalog-state">
            <Alert tone="error" title="Impossible de charger le catalogue">
              {error}
            </Alert>
            <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              Réessayer
            </Button>
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={30} />}
            title="Aucun cours ne correspond"
            description="Essayez un autre mot-clé ou changez le niveau sélectionné pour élargir votre recherche."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setInput('')
                  setSearchParams(new URLSearchParams(), { replace: true })
                }}
              >
                Effacer les filtres
              </Button>
            }
          />
        ) : (
          <>
            <div className="catalog-grid">
              {courses.map((course) => (
                <CatalogCourseCard key={course.id} course={course} />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={pagination?.total_pages ?? 0}
              onPageChange={handlePageChange}
              total={pagination?.total}
              perPage={pagination?.per_page}
              showWhenSinglePage
            />
          </>
        )}
      </div>
    </div>
  )
}
