import { useMemo, useState } from 'react'
import { CheckCircle2, Code2, Play, RotateCcw, TriangleAlert, XCircle } from 'lucide-react'

import { Alert, Badge, Button, Card } from '../ui'
import { useAuth } from '../../contexts/useAuth'
import { EXERCISE_LANGUAGE_LABELS, type Exercise, type ExerciseRunResult } from '../../entities/exercise'
import { runExercise, submitExercise } from '../../services/exercise.service'
import { CodeEditor } from './CodeEditor'
import './ExercisePlayer.css'

const ERROR_TYPE_LABELS: Record<string, string> = {
  syntax: 'Erreur de syntaxe',
  runtime: 'Erreur d\'exécution',
  timeout: 'Délai dépassé',
  truncated: 'Sortie trop volumineuse',
  system: 'Erreur système',
  test: 'Test',
}

function stringify(value: unknown): string {
  if (value === undefined) return 'undefined'
  try {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function previewDoc(language: string, code: string, previewHtml: string): string {
  if (language === 'css') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${code}</style></head><body>${previewHtml}</body></html>`
  }
  return code
}

export function ExercisePlayer({ exercise, onSubmitted }: { exercise: Exercise; onSubmitted?: (result: ExerciseRunResult) => void }) {
  const { isAuthenticated } = useAuth()
  const initialCode = exercise.starter_code ?? ''
  const [code, setCode] = useState(initialCode)
  const [result, setResult] = useState<ExerciseRunResult | null>(null)
  const [busy, setBusy] = useState<null | 'run' | 'submit'>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const languageLabel = EXERCISE_LANGUAGE_LABELS[exercise.language] ?? exercise.language

  const summary = useMemo(() => {
    if (!result) return null
    if (result.all_passed) return { tone: 'success' as const, text: `Tous les tests sont réussis (${result.passed}/${result.total}).` }
    if (result.errors.length > 0) return { tone: 'error' as const, text: `Le code contient des erreurs — ${result.passed}/${result.total} test(s) réussi(s).` }
    return { tone: 'error' as const, text: `${result.failed} test(s) échoué(s) sur ${result.total}.` }
  }, [result])

  async function handleRun(mode: 'run' | 'submit') {
    if (!isAuthenticated) return
    setBusy(mode)
    setFeedback(null)
    try {
      const fn = mode === 'submit' ? submitExercise : runExercise
      const next = await fn(exercise.id, code)
      setResult(next)
      if (mode === 'submit') {
        setFeedback(next.all_passed ? 'Solution validée et enregistrée ! Progression mise à jour.' : 'Soumission enregistrée : certains tests échouent.')
        onSubmitted?.(next)
      }
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : 'Une erreur est survenue.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card className="exercise-player">
      <div className="exercise-player__head">
        <span className="exercise-player__icon" aria-hidden="true"><Code2 size={18} /></span>
        <div className="exercise-player__title">
          <strong>{exercise.title}</strong>
          <Badge tone="neutral">{languageLabel}</Badge>
        </div>
      </div>

      {exercise.instructions?.trim() ? (
        <p className="exercise-player__instructions">{exercise.instructions}</p>
      ) : null}

      {exercise.language === 'html' || exercise.language === 'css' ? (
        <div className="exercise-player__preview">
          <span className="exercise-player__editor-label">Aperçu rendu</span>
          <iframe
            title="Aperçu rendu"
            className="exercise-player__iframe"
            sandbox=""
            srcDoc={previewDoc(exercise.language, code, exercise.preview_html ?? '')}
          />
        </div>
      ) : null}

      <label className="exercise-player__editor-label">
        Votre code {languageLabel}
      </label>
      <CodeEditor
        value={code}
        onChange={setCode}
        language={exercise.language}
        placeholder={`Écrivez votre code ${languageLabel} ici…`}
        ariaLabel={`Éditeur de code ${languageLabel}`}
        minHeight="200px"
      />

      <div className="exercise-player__actions">
        <Button
          variant="primary"
          size="sm"
          icon={<Play size={15} />}
          loading={busy === 'run'}
          disabled={!isAuthenticated || busy !== null}
          onClick={() => void handleRun('run')}
        >
          Exécuter
        </Button>
        <Button
          variant="success"
          size="sm"
          icon={<CheckCircle2 size={15} />}
          loading={busy === 'submit'}
          disabled={!isAuthenticated || busy !== null}
          onClick={() => void handleRun('submit')}
        >
          Valider ma solution
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<RotateCcw size={15} />}
          disabled={busy !== null}
          onClick={() => { setCode(initialCode); setResult(null); setFeedback(null) }}
        >
          Réinitialiser
        </Button>
      </div>

      {!isAuthenticated ? (
        <p className="exercise-player__hint">Connectez-vous pour exécuter votre code et valider votre solution.</p>
      ) : null}

      {feedback ? <Alert tone={result?.all_passed ? 'success' : 'error'}>{feedback}</Alert> : null}

      {result ? (
        <div className="exercise-results">
          {summary ? <Alert tone={summary.tone}>{summary.text}</Alert> : null}

          {result.errors.length > 0 ? (
            <section className="exercise-results__section">
              <h4 className="exercise-results__heading"><TriangleAlert size={15} aria-hidden="true" /> Erreurs</h4>
              <ul className="exercise-errors">
                {result.errors.map((error, index) => (
                  <li key={index} className="exercise-error">
                    <span className="exercise-error__type">{ERROR_TYPE_LABELS[error.type] ?? error.type}</span>
                    {error.line !== undefined ? <span className="exercise-error__line">ligne {error.line}</span> : null}
                    <pre className="exercise-error__message">{error.message}</pre>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {result.total > 0 ? (
            <section className="exercise-results__section">
              <h4 className="exercise-results__heading">
                Tests <span className="exercise-results__count">{result.passed}/{result.total}</span>
              </h4>
              <ul className="exercise-tests">
                {result.tests.map((test, index) => (
                  <li key={index} className={`exercise-test ${test.passed ? 'exercise-test--passed' : 'exercise-test--failed'}`}>
                    <span className="exercise-test__icon" aria-hidden="true">
                      {test.passed ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    </span>
                    <div className="exercise-test__body">
                      <strong>{test.name}</strong>
                      <span className="exercise-test__status">{test.passed ? 'Réussi' : 'Échoué'}</span>
                      {!test.passed && test.message ? <p className="exercise-test__message">{test.message}</p> : null}
                      {!test.passed && (test.expected !== undefined || test.actual !== undefined) ? (
                        <div className="exercise-test__diff">
                          {test.expected !== undefined ? <div><span>Attendu</span><pre>{stringify(test.expected)}</pre></div> : null}
                          {test.actual !== undefined ? <div><span>Obtenu</span><pre>{stringify(test.actual)}</pre></div> : null}
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {(result.stdout.trim() || result.stderr.trim()) ? (
            <section className="exercise-results__section">
              <h4 className="exercise-results__heading">Console</h4>
              {result.stdout.trim() ? <pre className="exercise-console">{result.stdout}</pre> : null}
              {result.stderr.trim() ? <pre className="exercise-console exercise-console--stderr">{result.stderr}</pre> : null}
            </section>
          ) : null}

          <p className="exercise-results__meta">Exécuté en {result.duration_ms} ms.</p>
        </div>
      ) : null}
    </Card>
  )
}
