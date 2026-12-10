import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui'
import type {
  Question,
  QuestionLevel,
  QuestionType,
} from '../../entities/quiz'
import { QUESTION_LEVEL_LABELS } from '../../entities/quiz'
import { useToast } from '../../hooks/useToast'
import { toErrorMessage } from '../../services/apiClient'
import {
  createQuestion,
  deleteQuestion,
  getQuestions,
  updateQuestion,
} from '../../services/question.service'
import './QuestionBank.css'

const LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Tous les niveaux' },
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

const FORM_LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'beginner', label: 'Débutant' },
  { value: 'intermediate', label: 'Intermédiaire' },
  { value: 'advanced', label: 'Avancé' },
]

interface FormState {
  open: boolean
  id: string | null
  technology: string
  skill: string
  level: QuestionLevel
  type: QuestionType
  prompt: string
  options: string[]
  correctOptions: number[]
  explanation: string
  isActive: boolean
}

function emptyForm(): FormState {
  return {
    open: false,
    id: null,
    technology: '',
    skill: '',
    level: 'beginner',
    type: 'single',
    prompt: '',
    options: ['', ''],
    correctOptions: [],
    explanation: '',
    isActive: true,
  }
}

function toForm(question: Question): FormState {
  return {
    open: true,
    id: question.id,
    technology: question.technology,
    skill: question.skill,
    level: question.level,
    type: question.type,
    prompt: question.prompt,
    options: [...question.options],
    correctOptions: [...(question.correct_options ?? [])],
    explanation: question.explanation ?? '',
    isActive: question.is_active ?? true,
  }
}

export function QuestionBank() {
  const toast = useToast()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [technology, setTechnology] = useState('')
  const [level, setLevel] = useState('')
  const [form, setForm] = useState<FormState>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<Question | null>(null)
  const [deleting, setDeleting] = useState(false)

  function reload() {
    setReloadKey((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    getQuestions(
      {
        technology: technology || undefined,
        level: (level || undefined) as QuestionLevel | undefined,
        includeInactive: true,
      },
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setQuestions(data)
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(toErrorMessage(cause))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [technology, level, reloadKey])

  const technologies = useMemo(
    () => [...new Set(questions.map((question) => question.technology))].sort(),
    [questions],
  )

  const stats = useMemo(
    () => ({
      total: questions.length,
      active: questions.filter((question) => question.is_active).length,
      skills: new Set(questions.map((question) => question.skill)).size,
    }),
    [questions],
  )

  function openCreate() {
    setForm({ ...emptyForm(), open: true })
    setFormError('')
  }

  function openEdit(question: Question) {
    setForm(toForm(question))
    setFormError('')
  }

  function updateOption(index: number, value: string) {
    setForm((previous) => ({
      ...previous,
      options: previous.options.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    }))
  }

  function toggleCorrect(index: number) {
    setForm((previous) => {
      if (previous.type === 'single') {
        return { ...previous, correctOptions: [index] }
      }

      return {
        ...previous,
        correctOptions: previous.correctOptions.includes(index)
          ? previous.correctOptions.filter((value) => value !== index)
          : [...previous.correctOptions, index].sort((a, b) => a - b),
      }
    })
  }

  async function handleSave() {
    setSaving(true)
    setFormError('')

    try {
      const options = form.options.map((option) => option.trim())
      const payload = {
        technology: form.technology.trim(),
        skill: form.skill.trim(),
        level: form.level,
        type: form.type,
        prompt: form.prompt.trim(),
        options,
        correctOptions: form.correctOptions,
        explanation: form.explanation.trim() ? form.explanation.trim() : null,
        isActive: form.isActive,
      }

      if (form.id) {
        await updateQuestion(form.id, payload)
      } else {
        await createQuestion(payload)
      }

      toast.success(form.id ? 'Question mise à jour.' : 'Question créée.')
      setForm(emptyForm())
      reload()
    } catch (cause) {
      setFormError(toErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return

    setDeleting(true)
    try {
      await deleteQuestion(confirmDelete.id)
      toast.success('Question supprimée.')
      setConfirmDelete(null)
      reload()
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="question-bank">
      <PageHeader
        eyebrow="Évaluation"
        title="Banque de questions"
        description="Créez des questions QCM et techniques par technologie, avec correction automatique et explications."
        actions={
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={openCreate}
          >
            Nouvelle question
          </Button>
        }
      />

      <div className="question-bank__stats">
        <Card className="question-bank__stat">
          <ListChecks size={18} />
          <span>
            <strong>{stats.total}</strong>
            <small>Questions</small>
          </span>
        </Card>
        <Card className="question-bank__stat">
          <CheckCircle2 size={18} />
          <span>
            <strong>{stats.active}</strong>
            <small>Actives</small>
          </span>
        </Card>
        <Card className="question-bank__stat">
          <XCircle size={18} />
          <span>
            <strong>{stats.skills}</strong>
            <small>Compétences</small>
          </span>
        </Card>
      </div>

      <Card className="question-bank__filters">
        <Select
          label="Technologie"
          value={technology}
          onChange={(event) => setTechnology(event.target.value)}
          options={[
            { value: '', label: 'Toutes les technologies' },
            ...technologies.map((item) => ({ value: item, label: item })),
          ]}
        />
        <Select
          label="Niveau"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
          options={LEVEL_OPTIONS}
        />
      </Card>

      {error ? <Alert tone="error">{error}</Alert> : null}

      {loading ? (
        <Card className="question-bank__panel">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="question-bank__skeleton">
              <Skeleton width="60%" height={16} />
              <Skeleton width="30%" height={14} />
            </div>
          ))}
        </Card>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={26} />}
          title="Aucune question"
          description="Créez votre première question pour alimenter les quiz de vos formations."
          action={
            <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>
              Nouvelle question
            </Button>
          }
        />
      ) : (
        <div className="question-bank__list">
          {questions.map((question) => (
            <Card key={question.id} className="question-bank__item">
              <div className="question-bank__item-head">
                <div className="question-bank__item-tags">
                  <Badge tone="neutral">{question.technology}</Badge>
                  <Badge tone="info">{question.skill}</Badge>
                  <Badge tone="neutral">
                    {QUESTION_LEVEL_LABELS[question.level]}
                  </Badge>
                  <Badge tone="neutral">
                    {question.type === 'multiple'
                      ? 'Choix multiple'
                      : 'Choix unique'}
                  </Badge>
                  {question.is_active === false ? (
                    <Badge tone="warning">Inactive</Badge>
                  ) : null}
                </div>
                <div className="table__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Modifier la question"
                    aria-label={`Modifier ${question.prompt}`}
                    onClick={() => openEdit(question)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Supprimer la question"
                    aria-label={`Supprimer ${question.prompt}`}
                    onClick={() => setConfirmDelete(question)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p className="question-bank__prompt">{question.prompt}</p>

              <ul className="question-bank__options">
                {question.options.map((option, index) => {
                  const correct = (question.correct_options ?? []).includes(index)

                  return (
                    <li
                      key={index}
                      className={
                        correct ? 'question-bank__option--correct' : undefined
                      }
                    >
                      <span>{option}</span>
                      {correct ? <CheckCircle2 size={14} /> : null}
                    </li>
                  )
                })}
              </ul>

              {question.explanation?.trim() ? (
                <p className="question-bank__explanation">
                  <strong>Explication :</strong> {question.explanation}
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={form.open}
        onClose={() => setForm(emptyForm())}
        title={form.id ? 'Modifier la question' : 'Nouvelle question'}
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setForm(emptyForm())}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={() => void handleSave()}
            >
              {form.id ? 'Enregistrer' : 'Créer'}
            </Button>
          </>
        }
      >
        <div className="question-form">
          {formError ? <Alert tone="error">{formError}</Alert> : null}

          <div className="question-form__grid">
            <Input
              label="Technologie"
              value={form.technology}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  technology: event.target.value,
                }))
              }
              placeholder="JavaScript, React, MySQL…"
              maxLength={50}
            />
            <Input
              label="Compétence"
              value={form.skill}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  skill: event.target.value,
                }))
              }
              placeholder="Tableaux JavaScript"
              maxLength={150}
            />
            <Select
              label="Niveau"
              value={form.level}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  level: event.target.value as QuestionLevel,
                }))
              }
              options={FORM_LEVEL_OPTIONS}
            />
            <Select
              label="Type"
              value={form.type}
              onChange={(event) => {
                const type = event.target.value as QuestionType
                setForm((previous) => ({
                  ...previous,
                  type,
                  correctOptions:
                    type === 'single'
                      ? previous.correctOptions.slice(0, 1)
                      : previous.correctOptions,
                }))
              }}
              options={[
                { value: 'single', label: 'Choix unique' },
                { value: 'multiple', label: 'Choix multiple' },
              ]}
            />
          </div>

          <Textarea
            label="Énoncé"
            value={form.prompt}
            onChange={(event) =>
              setForm((previous) => ({
                ...previous,
                prompt: event.target.value,
              }))
            }
            rows={3}
            maxLength={5_000}
            placeholder="Quelle propriété CSS active Flexbox ?"
          />

          <div className="question-form__options">
            <div className="question-form__options-head">
              <strong>Propositions</strong>
              <span>Cochez la ou les bonnes réponses.</span>
            </div>

            {form.options.map((option, index) => (
              <div className="question-form__option" key={index}>
                <input
                  type={form.type === 'single' ? 'radio' : 'checkbox'}
                  name="correct-option"
                  checked={form.correctOptions.includes(index)}
                  onChange={() => toggleCorrect(index)}
                  aria-label={`Marquer la proposition ${index + 1} comme correcte`}
                />
                <Input
                  value={option}
                  onChange={(event) => updateOption(index, event.target.value)}
                  placeholder={`Proposition ${index + 1}`}
                  maxLength={500}
                />
                {form.options.length > 2 ? (
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    aria-label={`Supprimer la proposition ${index + 1}`}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        options: previous.options.filter(
                          (_item, optionIndex) => optionIndex !== index,
                        ),
                        correctOptions: previous.correctOptions
                          .filter((value) => value !== index)
                          .map((value) => (value > index ? value - 1 : value)),
                      }))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                ) : null}
              </div>
            ))}

            {form.options.length < 8 ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() =>
                  setForm((previous) => ({
                    ...previous,
                    options: [...previous.options, ''],
                  }))
                }
              >
                Ajouter une proposition
              </Button>
            ) : null}
          </div>

          <Textarea
            label="Explication (affichée après correction)"
            value={form.explanation}
            onChange={(event) =>
              setForm((previous) => ({
                ...previous,
                explanation: event.target.value,
              }))
            }
            rows={2}
            maxLength={5_000}
            placeholder="La bonne réponse est…"
          />

          <label className="question-form__active">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  isActive: event.target.checked,
                }))
              }
            />
            Question active dans les quiz
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => void handleDelete()}
        title="Supprimer la question"
        message={`Supprimer « ${confirmDelete?.prompt ?? 'cette question'} » ? Elle sera retirée de tous les quiz.`}
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />
    </div>
  )
}
