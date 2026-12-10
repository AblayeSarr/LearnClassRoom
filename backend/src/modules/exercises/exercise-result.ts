import type { ExerciseTest } from './exercise.model.js'

export type ExerciseErrorType =
  | 'syntax'
  | 'runtime'
  | 'timeout'
  | 'truncated'
  | 'system'
  | 'test'

export interface ExerciseRunError {
  type: ExerciseErrorType
  message: string
  line?: number
}

export interface ExerciseTestResult {
  name: string
  passed: boolean
  message?: string
  expected?: unknown
  actual?: unknown
}

export interface ExerciseRunResult {
  /** Le code s'est exécuté sans erreur fatale. */
  success: boolean
  /** Tous les tests ont été exécutés et sont passés (et le code n'a pas d'erreur). */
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
}

export function testName(test: ExerciseTest, fallback: string): string {
  return test.name?.trim() || fallback
}
