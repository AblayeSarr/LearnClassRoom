import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Target,
  Users,
} from 'lucide-react'
import {
  DoodleArrowCurve,
  DoodleCompass,
  DoodleHeart,
  DoodleLightbulb,
  DoodleTrending,
  DoodleUnderline,
} from '../../assets/icons'
import { Badge, Card, StatCard } from '../../components/ui'
import './About.css'

const VALUES = [
  {
    title: 'Accessibilité',
    description: 'Des parcours compréhensibles par tous, quel que soit le point de départ.',
    icon: <DoodleCompass size={26} />,
  },
  {
    title: 'Clarté',
    description: 'Des contenus concrets, structurés et pensés pour être mis en pratique.',
    icon: <DoodleLightbulb size={26} />,
  },
  {
    title: 'Progression',
    description: 'Des étapes visibles et mesurables pour garder la motivation intacte.',
    icon: <DoodleTrending size={26} />,
  },
  {
    title: 'Communauté',
    description: 'Un espace bienveillant où chacun avance avec les autres.',
    icon: <DoodleHeart size={26} />,
  },
]

const PILLARS = [
  {
    title: 'Observer',
    description: 'Comprendre les besoins réels des apprenants et des enseignants.',
  },
  {
    title: 'Construire',
    description: 'Concevoir des cours courts, pratiques et régulièrement améliorés.',
  },
  {
    title: 'Accompagner',
    description: 'Suivre chaque progression pour célébrer les réussites, même modestes.',
  },
]

export function About() {
  return (
    <div className="about-page">
      <section className="about-hero">
        <span className="about-hero__orb" aria-hidden="true" />
        <div className="container about-hero__inner">
          <Badge tone="info" className="about-hero__badge">
            <Sparkles size={14} /> À propos de la plateforme
          </Badge>
          <h1 className="about-hero__title">
            Apprendre doit être une évidence, <span>pas un obstacle.</span>
          </h1>
          <span className="about-hero__hand-underline" aria-hidden="true">
            <DoodleUnderline />
          </span>
          <p className="about-hero__description">
            Nous concevons un espace d'apprentissage simple, humain et exigeant, où chaque
            leçon rapproche un peu plus de la maîtrise.
          </p>
          <span className="about-hero__doodle-note" aria-hidden="true">
            Notre manifeste <DoodleArrowCurve size={24} />
          </span>
          <div className="about-hero__actions">
            <Link to="/courses" className="btn btn--primary btn--lg">
              Découvrir les cours <ArrowRight size={18} />
            </Link>
            <Link to="/" className="btn btn--outline btn--lg">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </section>

      <section className="about-mission container">
        <div className="about-mission__copy">
          <span className="about-eyebrow">Notre mission</span>
          <h2>Rendre la montée en compétences accessible à chacun.</h2>
          <p>
            Trop souvent, l'apprentissage en ligne se perd dans des interfaces complexes et des
            contenus sans suite. Nous avons choisi l'inverse : des parcours lisibles, des objectifs
            clairs et un suivi qui donne envie de continuer.
          </p>
          <p>
            Notre plateforme réunit des cours mis à jour, des modules structurés et des outils de
            suivi pour transformer une curiosité en véritable progression.
          </p>
          <ul className="about-mission__list">
            <li><CheckCircle2 size={18} /> Des contenus vérifiés par des enseignants</li>
            <li><CheckCircle2 size={18} /> Une progression visible à chaque leçon</li>
            <li><CheckCircle2 size={18} /> Un accès simple, où que vous soyez</li>
          </ul>
        </div>
        <Card padding="lg" className="about-mission__panel">
          <span className="about-mission__quote-mark" aria-hidden="true">“</span>
          <blockquote>
            Le meilleur cours est celui que l'on termine. Notre rôle est de rendre cette étape
            naturelle, agréable et motivating.
          </blockquote>
          <div className="about-mission__signature">
            <span className="about-mission__avatar" aria-hidden="true"><GraduationCap size={20} /></span>
            <div>
              <strong>L'équipe pédagogique</strong>
              <span>Conceptrice de parcours</span>
            </div>
          </div>
        </Card>
      </section>

      <section className="about-numbers">
        <div className="container">
          <div className="about-section-head">
            <span className="about-eyebrow">En chiffres</span>
            <h2>Une plateforme faite pour durer</h2>
          </div>
          <div className="about-numbers__grid">
            <StatCard
              label="Cours publiés"
              value="120+"
              hint="Des parcours dans plusieurs domaines"
              icon={<BookOpen size={22} />}
            />
            <StatCard
              label="Apprenants"
              value="25 000"
              hint="Motivés par la progression"
              tone="info"
              icon={<Users size={22} />}
            />
            <StatCard
              label="Leçons terminées"
              value="380 k"
              hint="Une communauté en mouvement"
              tone="success"
              icon={<Target size={22} />}
            />
          </div>
        </div>
      </section>

      <section className="about-values container">
        <div className="about-section-head">
          <span className="about-eyebrow">Nos valeurs</span>
          <h2>Ce qui guide chacune de nos décisions</h2>
          <p>Quatre principes simples, appliqués à chaque cours et à chaque interaction.</p>
        </div>
        <div className="about-values__grid">
          {VALUES.map((value) => (
            <Card key={value.title} padding="lg" hover className="about-value">
              <span className="about-value__icon" aria-hidden="true">{value.icon}</span>
              <h3>{value.title}</h3>
              <p>{value.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="about-method">
        <div className="container about-method__inner">
          <div className="about-method__intro">
            <span className="about-eyebrow">Notre méthode</span>
            <h2>De la curiosité à la maîtrise, sans détour.</h2>
            <p>
              Chaque parcours suit le même rythme : comprendre l'essentiel, pratiquer
              immédiatement et mesurer les acquis.
            </p>
          </div>
          <div className="about-method__steps">
            {PILLARS.map((pillar, index) => (
              <div className="about-method__step" key={pillar.title}>
                <span className="about-method__index">0{index + 1}</span>
                <div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-cta">
        <div className="container about-cta__inner">
          <div>
            <h2>Envie d'apprendre avec nous ?</h2>
            <p>Le catalogue est ouvert à tous. Votre prochain parcours n'attend que vous.</p>
          </div>
          <Link to="/courses" className="btn btn--primary btn--lg">
            Explorer le catalogue <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  )
}
