import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  RotateCcw,
  XCircle,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
} from '../../components/ui'
import type { QuizAttempt } from '../../entities/quiz'
import { toErrorMessage } from '../../services/apiClient'
import {
  getMyQuizAttempts,
  getMySkillResults,
} from '../../services/quiz.service'
import type { SkillStats } from '../../entities/quiz'
import './QuizResults.css'

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function QuizResults() {
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [stats, setStats] = useState<SkillStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    Promise.all([
      getMyQuizAttempts(controller.signal),
      getMySkillResults(controller.signal),
    ])
      .then(([attemptData, statsData]) => {
        if (controller.signal.aborted) return
        setAttempts(attemptData)
        setStats(statsData)
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const average = useMemo(() => {
    if (attempts.length === 0) return 0
    const sum = attempts.reduce((total, attempt) => total + attempt.score, 0)
    return Math.round(sum / attempts.length)
  }, [attempts])

  return (
    <div className="quiz-results">
      <PageHeader
        eyebrow="Espace apprenant"
        title="Quiz et résultats"
        description="Retrouvez l’historique de vos tentatives et vos résultats par compétence."
        actions={
          <Link to="/my-courses" className="btn btn--outline">
            <ClipboardList size={16} /> Mes cours
          </Link>
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      {loading ? (
        <>
          <div className="quiz-results__stats">
            {[0, 1, 2].map((index) => (
              <Card key={index} className="quiz-results__skeleton">
                <Skeleton width="45%" height={14} />
                <Skeleton width="30%" height={26} />
              </Card>
            ))}
          </div>
          <Card className="quiz-results__skeleton-panel">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} width="70%" height={16} />
            ))}
          </Card>
        </>
      ) : (
        <>
          <div className="quiz-results__stats">
            <StatCard
              label="Tentatives terminées"
              value={String(stats?.attempts ?? attempts.length)}
              icon={<ClipboardList size={22} />}
            />
            <StatCard
              label="Score moyen"
              value={`${average}%`}
              icon={<BarChart3 size={22} />}
              tone="info"
            />
            <StatCard
              label="Compétences évaluées"
              value={String(stats?.skills.length ?? 0)}
              icon={<GraduationCap size={22} />}
              tone="success"
            />
          </div>

          <Card className="quiz-results__panel">
            <div className="quiz-results__panel-head">
              <h2>Résultats par compétence</h2>
              <span>
                {stats?.correct ?? 0}/{stats?.total ?? 0} bonnes réponses
              </span>
            </div>

            {(stats?.skills.length ?? 0) === 0 ? (
              <p className="quiz-results__empty">
                Passez un quiz pour voir apparaître vos résultats par
                compétence.
              </p>
            ) : (
              <ul className="quiz-results__skills">
                {(stats?.skills ?? []).map((skill) => (
                  <li key={skill.skill} className="quiz-results__skill">
                    <span className="quiz-results__skill-name">
                      {skill.skill}
                    </span>
                    <span
                      className="quiz-results__skill-bar"
                      aria-hidden="true"
                    >
                      <span style={{ width: `${skill.percentage}%` }} />
                    </span>
                    <span className="quiz-results__skill-value">
                      {skill.percentage}% ({skill.correct}/{skill.total})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="quiz-results__history">
            <div className="quiz-results__panel-head">
              <h2>Historique des tentatives</h2>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setReloadKey((value) => value + 1)}
              >
                <RotateCcw size={15} /> Actualiser
              </button>
            </div>

            {attempts.length === 0 ? (
              <EmptyState
                icon={<ClipboardList size={26} />}
                title="Aucune tentative"
                description="Les quiz de vos leçons apparaissent dans le détail des cours. Commencez un quiz pour enregistrer votre premier résultat."
                action={
                  <Link to="/courses" className="btn btn--primary">
                    Parcourir le catalogue
                  </Link>
                }
              />
            ) : (
              <ul className="quiz-results__attempts">
                {attempts.map((attempt) => (
                  <li key={attempt.id}>
                    <Card className="quiz-results__attempt">
                      <div className="quiz-results__attempt-head">
                        <div>
                          <strong>
                            {attempt.quiz?.title ?? 'Quiz de formation'}
                          </strong>
                          <small>{formatDate(attempt.completed_at)}</small>
                        </div>
                        <div className="quiz-results__attempt-score">
                          <Badge tone={attempt.passed ? 'success' : 'warning'}>
                            {attempt.passed ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <XCircle size={13} />
                            )}
                            {attempt.score}%
                          </Badge>
                          <span>
                            {attempt.correct_count}/{attempt.total}
                          </span>
                        </div>
                      </div>

                      {attempt.skill_results.length > 0 ? (
                        <div className="quiz-results__attempt-skills">
                          {attempt.skill_results.map((skill) => (
                            <Badge key={skill.skill} tone="neutral">
                              {skill.skill} · {skill.percentage}%
                            </Badge>
                          ))}
                        </div>
                      ) : null}

                      {attempt.results ? (
                        <details className="quiz-results__details">
                          <summary>Voir la correction et les explications</summary>
                          <ul>
                            {attempt.results.map((result, index) => (
                              <li
                                key={result.question_id}
                                className={
                                  result.is_correct
                                    ? 'quiz-results__correction--correct'
                                    : 'quiz-results__correction--wrong'
                                }
                              >
                                <strong>
                                  {index + 1}. {result.prompt}
                                </strong>
                                <p>
                                  Votre réponse :{' '}
                                  {result.selected_options.length > 0
                                    ? result.selected_options
                                        .map(
                                          (option) =>
                                            result.options[option] ?? '—',
                                        )
                                        .join(', ')
                                    : 'aucune'}
                                </p>
                                {!result.is_correct ? (
                                  <p>
                                    Bonne réponse :{' '}
                                    {result.correct_options
                                      .map(
                                        (option) =>
                                          result.options[option] ?? '—',
                                      )
                                      .join(', ')}
                                  </p>
                                ) : null}
                                {result.explanation ? (
                                  <p className="quiz-results__explanation">
                                    {result.explanation}
                                  </p>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
