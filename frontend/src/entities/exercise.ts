// ============================================
// Exercices pratiques de programmation
// ============================================

export type ExerciseLanguage = string

export const EXERCISE_LANGUAGES: ExerciseLanguage[] = [
  'html',
  'css',
  'javascript',
  'typescript',
  'python',
  'php',
]

export const EXERCISE_LANGUAGE_LABELS: Record<string, string> = {
  html: 'HTML',
  css: 'CSS',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  php: 'PHP',
}

export type StdoutMatch = 'exact' | 'trim' | 'contains'

export type ExerciseTest =
  | { kind: 'no_error'; name?: string }
  | { kind: 'stdout'; name?: string; input?: string; expected: string; match?: StdoutMatch }
  | { kind: 'expression'; name?: string; expression: string; expected: unknown }
  | { kind: 'function'; name?: string; functionName: string; args?: unknown[]; expected: unknown }
  | {
      kind: 'html'
      name?: string
      selector: string
      count?: number
      text?: string
      textContains?: string
      attribute?: string
      attributeValue?: string
    }
  | { kind: 'css'; name?: string; selector: string; property: string; value?: string; valueContains?: string }

export interface Exercise {
  id: string
  lesson_id: string
  title: string
  instructions: string | null
  language: ExerciseLanguage
  starter_code: string | null
  preview_html: string | null
  tests: ExerciseTest[]
  position: number
  created_at?: string
  updated_at?: string
}

export interface ExerciseTestResult {
  name: string
  passed: boolean
  message?: string
  expected?: unknown
  actual?: unknown
}

export type ExerciseErrorType = 'syntax' | 'runtime' | 'timeout' | 'truncated' | 'system' | 'test'

export interface ExerciseRunError {
  type: ExerciseErrorType
  message: string
  line?: number
}

export interface ExerciseRunResult {
  success: boolean
  all_passed: boolean
  language: string
  tests: ExerciseTestResult[]
  passed: number
  failed: number
  total: number
  errors: ExerciseRunError[]
  stdout: string
  stderr: string
  duration_ms: number
  submission_id?: string
  progress?: { lesson_id: string; completed: boolean; completed_at: string | null } | null
}

export interface ExerciseSubmission {
  id: string
  exercise_id: string
  user_id: string
  code: string
  passed: boolean
  results: ExerciseRunResult | null
  created_at: string
  updated_at: string
}

export interface CreateExercisePayload {
  lessonId: string
  title: string
  instructions?: string | null
  language?: ExerciseLanguage
  starterCode?: string | null
  previewHtml?: string | null
  tests?: ExerciseTest[]
  position?: number
}

export interface UpdateExercisePayload {
  title?: string
  instructions?: string | null
  language?: ExerciseLanguage
  starterCode?: string | null
  previewHtml?: string | null
  tests?: ExerciseTest[]
  position?: number
}
