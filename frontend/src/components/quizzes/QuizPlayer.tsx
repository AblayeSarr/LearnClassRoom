import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react'

import { Alert, Badge, Button, Card } from '../ui'
import { useAuth } from '../../contexts/useAuth'
import type {
  QuizQuestionResult,
  QuizSummary,
  StartQuizAttemptResult,
  SubmitQuizAttemptResult,
} from '../../entities/quiz'
import {
  startQuizAttempt,
  submitQuizAttempt,
} from '../../services/quiz.service'
import './QuizPlayer.css'

interface QuizPlayerProps {
  quiz: QuizSummary
  onCompleted?: () => void
}

function isSelected(
  answers: Record<string, number[]>,
  questionId: string,
  index: number,
): boolean {
  return (answers[questionId] ?? []).includes(index)
}

export function QuizPlayer({ quiz, onCompleted }: QuizPlayerProps) {
  const { isAuthenticated } = useAuth()
  const [session, setSession] = useState<StartQuizAttemptResult | null>(null)
  const [answers, setAnswers] = useState<Record<string, number[]>>({})
  const [result, setResult] = useState<SubmitQuizAttemptResult | null>(null)
  const [busy, setBusy] = useState<null | 'start' | 'submit'>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const summary = useMemo(() => {
    if (!session) {
      return `${quiz.question_count ? `${quiz.question_count} question(s)` : 'Questions aléatoires'} · Score requis : ${quiz.pass_score}%`
    }

    return `${session.questions.length} question(s) · Score requis : ${quiz.pass_score}%`
  }, [quiz.pass_score, quiz.question_count, session])

  function toggleAnswer(questionId: string, index: number, multiple: boolean) {
    setAnswers((previous) => {
      const current = previous[questionId] ?? []

      if (!multiple) return { ...previous, [questionId]: [index] }

      const next = current.includes(index)
        ? current.filter((value) => value !== index)
        : [...current, index].sort((a, b) => a - b)

      return { ...previous, [questionId]: next }
    })
  }

  async function handleStart() {
    if (!isAuthenticated) return
    setBusy('start')
    setFeedback(null)
    try {
      const next = await startQuizAttempt(quiz.id)
      setSession(next)
      setAnswers({})
      setResult(null)
    } catch (cause) {
      setFeedback(
        cause instanceof Error ? cause.message : 'Impossible de démarrer le quiz.',
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleSubmit() {
    if (!session) return
    setBusy('submit')
    setFeedback(null)
    try {
      const next = await submitQuizAttempt(
        quiz.id,
        session.attempt.id,
        answers,
      )
      setResult(next)
      setFeedback(
        next.passed
          ? `Quiz réussi avec ${next.score}%. Progression mise à jour.`
          : `Score de ${next.score}%. Il faut ${next.quiz.pass_score}% pour valider.`,
      )
      if (next.passed) onCompleted?.()
    } catch (cause) {
      setFeedback(
        cause instanceof Error ? cause.message : 'Impossible de corriger le quiz.',
      )
    } finally {
      setBusy(null)
    }
  }

  function handleReset() {
    setSession(null)
    setAnswers({})
    setResult(null)
    setFeedback(null)
  }

  return (
    <Card className="quiz-player">
      <div className="quiz-player__head">
        <span className="quiz-player__icon" aria-hidden="true">
          <ClipboardList size={18} />
        </span>
        <div className="quiz-player__title">
          <strong>{quiz.title}</strong>
          <Badge tone="info">Quiz</Badge>
          {result ? (
            <Badge tone={result.passed ? 'success' : 'warning'}>
              {result.passed ? 'Réussi' : 'À retravailler'}
            </Badge>
          ) : null}
        </div>
      </div>

      {quiz.description?.trim() ? (
        <p className="quiz-player__description">{quiz.description}</p>
      ) : null}

      <p className="quiz-player__summary">{summary}</p>

      {!isAuthenticated ? (
        <p className="quiz-player__hint">
          Connectez-vous pour répondre au quiz et enregistrer vos résultats.
        </p>
      ) : null}

      {feedback ? (
        <Alert tone={result?.passed ? 'success' : result ? 'warning' : 'error'}>
          {feedback}
        </Alert>
      ) : null}

      {!session && !result ? (
        <div className="quiz-player__actions">
          <Button
            variant="primary"
            size="sm"
            icon={<Play size={15} />}
            loading={busy === 'start'}
            disabled={!isAuthenticated || busy !== null}
            onClick={() => void handleStart()}
          >
            Commencer le quiz
          </Button>
        </div>
      ) : null}

      {session && !result ? (
        <div className="quiz-player__session">
          {session.questions.map((question, index) => {
            const multiple = question.type === 'multiple'

            return (
              <fieldset className="quiz-question" key={question.id}>
                <legend className="quiz-question__prompt">
                  <span className="quiz-question__index">{index + 1}.</span>
                  {question.prompt}
                  <Badge tone="neutral">
                    {question.type === 'multiple'
                      ? 'Choix multiple'
                      : 'Choix unique'}
                  </Badge>
                </legend>

                <div className="quiz-question__options">
                  {question.options.map((option, optionIndex) => (
                    <label
                      key={optionIndex}
                      className={`quiz-option ${
                        isSelected(answers, question.id, optionIndex)
                          ? 'quiz-option--selected'
                          : ''
                      }`}
                    >
                      <input
                        type={multiple ? 'checkbox' : 'radio'}
                        name={`quiz-${question.id}`}
                        checked={isSelected(answers, question.id, optionIndex)}
                        onChange={() =>
                          toggleAnswer(question.id, optionIndex, multiple)
                        }
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )
          })}

          <div className="quiz-player__actions">
            <Button
              variant="success"
              size="sm"
              icon={<CheckCircle2 size={15} />}
              loading={busy === 'submit'}
              disabled={busy !== null}
              onClick={() => void handleSubmit()}
            >
              Valider mes réponses
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcw size={15} />}
              disabled={busy !== null}
              onClick={handleReset}
            >
              Annuler
            </Button>
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="quiz-result">
          <div className="quiz-result__score">
            <span
              className={`quiz-result__score-value ${
                result.passed ? 'quiz-result__score-value--passed' : ''
              }`}
            >
              {result.score}%
            </span>
            <span className="quiz-result__score-label">
              {result.correct_count}/{result.total} bonnes réponses
            </span>
          </div>

          <section className="quiz-result__section">
            <h4 className="quiz-result__heading">
              <GraduationCap size={15} aria-hidden="true" /> Résultats par
              compétence
            </h4>
            <ul className="quiz-skills">
              {result.skill_results.map((skill) => (
                <li key={skill.skill} className="quiz-skill">
                  <span className="quiz-skill__name">{skill.skill}</span>
                  <span className="quiz-skill__bar" aria-hidden="true">
                    <span style={{ width: `${skill.percentage}%` }} />
                  </span>
                  <span className="quiz-skill__value">
                    {skill.correct}/{skill.total}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="quiz-result__section">
            <h4 className="quiz-result__heading">Correction et explications</h4>
            <ul className="quiz-corrections">
              {result.results.map((question, index) => (
                <QuizCorrection
                  key={question.question_id}
                  question={question}
                  index={index}
                />
              ))}
            </ul>
          </section>

          <div className="quiz-player__actions">
            <Button
              variant="primary"
              size="sm"
              icon={<RotateCcw size={15} />}
              onClick={() => {
                setSession(null)
                setResult(null)
                setFeedback(null)
                void handleStart()
              }}
            >
              Refaire le quiz
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  )
}

function QuizCorrection({
  question,
  index,
}: {
  question: QuizQuestionResult
  index: number
}) {
  return (
    <li
      className={`quiz-correction ${
        question.is_correct
          ? 'quiz-correction--correct'
          : 'quiz-correction--wrong'
      }`}
    >
      <div className="quiz-correction__head">
        <span className="quiz-correction__icon" aria-hidden="true">
          {question.is_correct ? (
            <CheckCircle2 size={16} />
          ) : (
            <XCircle size={16} />
          )}
        </span>
        <strong>
          {index + 1}. {question.prompt}
        </strong>
      </div>

      <ul className="quiz-correction__options">
        {question.options.map((option, optionIndex) => {
          const selected = question.selected_options.includes(optionIndex)
          const correct = question.correct_options.includes(optionIndex)
          const className = [
            'quiz-correction__option',
            correct ? 'quiz-correction__option--correct' : '',
            selected && !correct ? 'quiz-correction__option--wrong' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={optionIndex} className={className}>
              <span>{option}</span>
              {correct ? <Badge tone="success">Bonne réponse</Badge> : null}
              {selected && !correct ? (
                <Badge tone="danger">Votre réponse</Badge>
              ) : null}
            </li>
          )
        })}
      </ul>

      {question.explanation?.trim() ? (
        <p className="quiz-correction__explanation">
          <strong>Explication :</strong> {question.explanation}
        </p>
      ) : null}
    </li>
  )
}
