import { useEffect, useState } from 'react'
import { Plus, Save, Trash2, X } from 'lucide-react'

import { Alert, Badge, Button, Card, Input, Select, Textarea } from '../ui'
import {
  EXERCISE_LANGUAGES,
  EXERCISE_LANGUAGE_LABELS,
  type Exercise,
  type ExerciseLanguage,
  type ExerciseTest,
} from '../../entities/exercise'
import { createExercise, deleteExercise, getLanguages, updateExercise } from '../../services/exercise.service'
import { CodeEditor } from './CodeEditor'
import './ExerciseEditor.css'

const TEST_PRESETS: Record<string, ExerciseTest> = {
  no_error: { kind: 'no_error' },
  stdout: { kind: 'stdout', expected: 'hello' },
  expression: { kind: 'expression', expression: 'add(2, 3)', expected: 5 },
  function: { kind: 'function', functionName: 'add', args: [2, 3], expected: 5 },
  html: { kind: 'html', selector: 'h1' },
  css: { kind: 'css', selector: 'h1', property: 'color', value: 'red' },
}

const KIND_LABELS: Record<string, string> = {
  no_error: 'Aucune erreur',
  stdout: 'Sortie standard',
  expression: 'Expression',
  function: 'Fonction',
  html: 'HTML',
  css: 'CSS',
}

export interface ExerciseEditorProps {
  lessonId?: string
  exercise?: Exercise | null
  onSaved: () => void | Promise<void>
  onCancel?: () => void
  /** Si fourni, choix de la leçon restreint à ces leçons (ex. leçons du module). */
  lessons?: Array<{ id: string; title: string }>
}

export function ExerciseEditor({ lessonId, exercise, onSaved, onCancel, lessons }: ExerciseEditorProps) {
  const editing = Boolean(exercise)
  const scopedLessons = lessons ?? []
  const [targetLessonId, setTargetLessonId] = useState(lessonId ?? scopedLessons[0]?.id ?? '')
  const [title, setTitle] = useState(exercise?.title ?? '')
  const [instructions, setInstructions] = useState(exercise?.instructions ?? '')
  const [language, setLanguage] = useState<ExerciseLanguage>(exercise?.language ?? 'javascript')
  const [languageOptions, setLanguageOptions] = useState<string[]>(EXERCISE_LANGUAGES)

  useEffect(() => {
    let active = true
    getLanguages()
      .then((res) => {
        if (!active) return
        const all = Array.from(new Set([...(res.builtin ?? []), ...(res.extra ?? [])]))
        setLanguageOptions(all.length > 0 ? all : EXERCISE_LANGUAGES)
      })
      .catch(() => { if (active) setLanguageOptions(EXERCISE_LANGUAGES) })
    return () => { active = false }
  }, [])
  const [starterCode, setStarterCode] = useState(exercise?.starter_code ?? '')
  const [previewHtml, setPreviewHtml] = useState(exercise?.preview_html ?? '')
  const [position, setPosition] = useState(String(exercise?.position ?? 0))
  const [testsJson, setTestsJson] = useState(() => JSON.stringify(exercise?.tests ?? [], null, 2))
  const [testsError, setTestsError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function appendPreset(kind: keyof typeof TEST_PRESETS) {
    let current: ExerciseTest[] = []
    try {
      const parsed = JSON.parse(testsJson || '[]')
      if (Array.isArray(parsed)) current = parsed
    } catch {
      current = []
    }
    const next = [...current, TEST_PRESETS[kind]]
    setTestsJson(JSON.stringify(next, null, 2))
    setTestsError('')
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')

    let tests: ExerciseTest[] = []
    const raw = testsJson.trim()
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) throw new Error('Les tests doivent être un tableau JSON.')
        tests = parsed
      } catch (cause) {
        setTestsError(cause instanceof Error ? cause.message : 'JSON invalide.')
        return
      }
    }

    if (title.trim().length < 2) {
      setError('Le titre doit contenir au moins 2 caractères.')
      return
    }

    setBusy(true)
    try {
      const payload = {
        title: title.trim(),
        instructions: instructions.trim() || null,
        language,
        starterCode: starterCode || null,
        previewHtml: previewHtml || null,
        tests,
        position: Number(position) || 0,
      }

      if (editing && exercise) {
        await updateExercise(exercise.id, payload)
      } else {
        await createExercise({ lessonId: editing && exercise ? exercise.lesson_id : targetLessonId, ...payload })
      }
      await onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible d\'enregistrer l\'exercice.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!exercise) return
    setBusy(true)
    setError('')
    try {
      await deleteExercise(exercise.id)
      await onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de supprimer l\'exercice.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="exercise-editor">
      <form onSubmit={handleSubmit} className="exercise-editor__form">
        {!editing && scopedLessons.length > 0 ? (
          <Select label="Leçon (dans ce module uniquement)" value={targetLessonId} onChange={(event) => setTargetLessonId(event.target.value)} required>
            {scopedLessons.map((l) => (<option key={l.id} value={l.id}>{l.title}</option>))}
          </Select>
        ) : null}
        <div className="exercise-editor__row">
          <Input
            label="Titre de l'exercice"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex. Créer une fonction add()"
            required
            minLength={2}
            maxLength={200}
          />
          <Input
            label="Position"
            type="number"
            min={0}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
          <Select label="Langage" value={language} onChange={(event) => setLanguage(event.target.value as ExerciseLanguage)}>
            {languageOptions.map((lang) => (
              <option key={lang} value={lang}>{EXERCISE_LANGUAGE_LABELS[lang] ?? lang}</option>
            ))}
          </Select>
        </div>

        {(language === 'html' || language === 'css') ? (
          <Textarea
            label={language === 'css' ? 'HTML de contexte (aperçu, optionnel)' : 'HTML de contexte (optionnel)'}
            value={previewHtml}
            onChange={(event) => setPreviewHtml(event.target.value)}
            rows={4}
            className="exercise-editor__code"
            spellCheck={false}
            placeholder='<div class="box">…</div>'
          />
        ) : null}

        <Textarea
          label="Consignes"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          rows={3}
          placeholder="Décrivez ce que l'apprenant doit réaliser…"
        />

        <div className="field">
          <label className="field__label">Code de départ ({EXERCISE_LANGUAGE_LABELS[language]})</label>
          <CodeEditor
            value={starterCode}
            onChange={setStarterCode}
            language={language}
            ariaLabel={`Code de départ ${EXERCISE_LANGUAGE_LABELS[language]}`}
            minHeight="140px"
          />
        </div>

        <div className="exercise-editor__tests">
          <div className="exercise-editor__tests-head">
            <span className="field__label">Tests automatiques (JSON)</span>
            <div className="exercise-editor__presets">
              {Object.entries(KIND_LABELS).map(([kind, label]) => (
                <button key={kind} type="button" className="exercise-editor__preset" onClick={() => appendPreset(kind)}>
                  <Plus size={12} /> {label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            className="exercise-editor__json"
            value={testsJson}
            onChange={(event) => { setTestsJson(event.target.value); setTestsError('') }}
            rows={8}
            spellCheck={false}
            placeholder='[ { "kind": "expression", "expression": "add(2,3)", "expected": 5 } ]'
          />
          {testsError ? <span className="field__error" role="alert">{testsError}</span> : null}
          <p className="field__hint">
            Types : <Badge tone="neutral">no_error</Badge> <Badge tone="neutral">stdout</Badge>{' '}
            <Badge tone="neutral">expression</Badge> <Badge tone="neutral">function</Badge>{' '}
            <Badge tone="neutral">html</Badge> <Badge tone="neutral">css</Badge>
          </p>
        </div>

        {error ? <Alert tone="error">{error}</Alert> : null}

        <div className="exercise-editor__actions">
          <Button type="submit" variant="primary" size="sm" icon={<Save size={15} />} loading={busy}>
            {editing ? 'Enregistrer' : 'Créer l\'exercice'}
          </Button>
          {onCancel ? (
            <Button type="button" variant="ghost" size="sm" icon={<X size={15} />} onClick={onCancel} disabled={busy}>
              Annuler
            </Button>
          ) : null}
          {editing ? (
            <Button type="button" variant="danger" size="sm" icon={<Trash2 size={15} />} onClick={() => void handleDelete()} disabled={busy}>
              Supprimer
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  )
}
