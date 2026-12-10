import { useEffect, useMemo, useState } from 'react'
import { Save, Trash2, X } from 'lucide-react'

import { Alert, Badge, Button, Input, Select, Textarea } from '../ui'
import { toErrorMessage } from '../../services/apiClient'
import type { Question, QuizSummary } from '../../entities/quiz'
import { getQuestions } from '../../services/question.service'
import {
  createQuiz,
  deleteQuiz,
  getQuizForEditor,
  updateQuiz,
} from '../../services/quiz.service'
import './QuizEditor.css'

interface QuizEditorProps {
  lessonId: string
  quiz: QuizSummary | null
  onSaved: () => void | Promise<void>
  onCancel: () => void
}

export function QuizEditor({
  lessonId,
  quiz,
  onSaved,
  onCancel,
}: QuizEditorProps) {
  const [title, setTitle] = useState(quiz?.title ?? '')
  const [description, setDescription] = useState(quiz?.description ?? '')
  const [passScore, setPassScore] = useState(String(quiz?.pass_score ?? 60))
  const [randomize, setRandomize] = useState(quiz?.randomize ?? true)
  const [questionCount, setQuestionCount] = useState(
    quiz?.question_count ? String(quiz.question_count) : '',
  )
  const [isPublished, setIsPublished] = useState(quiz?.is_published ?? true)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [technologyFilter, setTechnologyFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError('')

      try {
        const bank = await getQuestions({}, controller.signal)
        if (controller.signal.aborted) return

        setQuestions(bank)

        if (quiz) {
          const details = await getQuizForEditor(quiz.id, controller.signal)
          if (controller.signal.aborted) return
          setSelectedIds(details.question_ids)
          setTitle(details.title)
          setDescription(details.description ?? '')
          setPassScore(String(details.pass_score))
          setRandomize(details.randomize)
          setQuestionCount(
            details.question_count ? String(details.question_count) : '',
          )
          setIsPublished(details.is_published)
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [quiz])

  const technologies = useMemo(
    () =>
      [...new Set(questions.map((question) => question.technology))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [questions],
  )

  const visibleQuestions = useMemo(
    () =>
      questions.filter(
        (question) =>
          !technologyFilter || question.technology === technologyFilter,
      ),
    [questions, technologyFilter],
  )

  function toggleQuestion(id: string) {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    )
  }

  async function handleDelete() {
    if (!quiz) return

    setDeleting(true)
    setError('')

    try {
      await deleteQuiz(quiz.id)
      await onSaved()
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    setError('')

    try {
      const payload = {
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        passScore: Number.parseInt(passScore, 10) || 0,
        randomize,
        questionCount: questionCount
          ? Number.parseInt(questionCount, 10)
          : null,
        isPublished,
        questionIds: selectedIds,
      }

      if (quiz) {
        await updateQuiz(quiz.id, payload)
      } else {
        await createQuiz({ ...payload, lessonId })
      }

      await onSaved()
    } catch (cause) {
      setError(toErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="quiz-editor">
      <div className="quiz-editor__head">
        <strong>{quiz ? 'Modifier le quiz' : 'Nouveau quiz'}</strong>
        <Badge tone="neutral">
          {selectedIds.length} question{selectedIds.length > 1 ? 's' : ''}
        </Badge>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="quiz-editor__grid">
        <Input
          label="Titre"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Quiz de fin de leçon"
          maxLength={200}
        />
        <Input
          label="Score de réussite (%)"
          type="number"
          min={0}
          max={100}
          value={passScore}
          onChange={(event) => setPassScore(event.target.value)}
        />
        <Input
          label="Nombre de questions (optionnel)"
          type="number"
          min={1}
          max={selectedIds.length || 100}
          value={questionCount}
          onChange={(event) => setQuestionCount(event.target.value)}
          hint="Vide = toutes les questions. Les questions sont tirées au hasard."
        />
        <Select
          label="Mode de sélection"
          value={randomize ? 'random' : 'ordered'}
          onChange={(event) => setRandomize(event.target.value === 'random')}
          options={[
            { value: 'random', label: 'Questions aléatoires' },
            { value: 'ordered', label: 'Ordre défini' },
          ]}
        />
        <Select
          label="Publication"
          value={isPublished ? 'published' : 'draft'}
          onChange={(event) =>
            setIsPublished(event.target.value === 'published')
          }
          options={[
            { value: 'published', label: 'Publié' },
            { value: 'draft', label: 'Brouillon' },
          ]}
        />
      </div>

      <Textarea
        label="Description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        rows={2}
        maxLength={5_000}
        placeholder="Ce quiz vérifie les acquis de la leçon…"
      />

      <div className="quiz-editor__bank-head">
        <strong>Questions du quiz</strong>
        <Select
          value={technologyFilter}
          onChange={(event) => setTechnologyFilter(event.target.value)}
          options={[
            { value: '', label: 'Toutes les technologies' },
            ...technologies.map((technology) => ({
              value: technology,
              label: technology,
            })),
          ]}
        />
      </div>

      {loading ? (
        <p className="quiz-editor__hint">Chargement de la banque…</p>
      ) : visibleQuestions.length === 0 ? (
        <p className="quiz-editor__hint">
          Aucune question dans cette technologie. Créez-en dans la banque de
          questions.
        </p>
      ) : (
        <ul className="quiz-editor__questions">
          {visibleQuestions.map((question) => {
            const checked = selectedIds.includes(question.id)

            return (
              <li
                key={question.id}
                className={`quiz-editor__question ${
                  checked ? 'quiz-editor__question--checked' : ''
                }`}
              >
                <label>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleQuestion(question.id)}
                  />
                  <span className="quiz-editor__question-body">
                    <span>{question.prompt}</span>
                    <span className="quiz-editor__question-meta">
                      <Badge tone="neutral">{question.technology}</Badge>
                      <Badge tone="info">{question.skill}</Badge>
                      <span className="quiz-editor__question-level">
                        {question.level}
                      </span>
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      {confirmDelete ? (
        <Alert tone="warning">
          Supprimer ce quiz et son historique de tentatives ?{' '}
          <strong>Cette action est définitive.</strong>
        </Alert>
      ) : null}

      <div className="quiz-editor__actions">
        <Button
          variant="primary"
          size="sm"
          icon={<Save size={15} />}
          loading={saving}
          disabled={
            saving || deleting || !title.trim() || selectedIds.length === 0
          }
          onClick={() => void handleSave()}
        >
          {quiz ? 'Enregistrer' : 'Créer le quiz'}
        </Button>
        {quiz ? (
          confirmDelete ? (
            <>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 size={15} />}
                loading={deleting}
                disabled={saving || deleting}
                onClick={() => void handleDelete()}
              >
                Confirmer la suppression
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
              >
                Annuler
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 size={15} />}
              onClick={() => setConfirmDelete(true)}
              disabled={saving}
            >
              Supprimer
            </Button>
          )
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          icon={<X size={15} />}
          onClick={onCancel}
          disabled={saving || deleting}
        >
          Annuler
        </Button>
      </div>
    </div>
  )
}
