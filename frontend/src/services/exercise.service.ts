import { apiRequest } from './apiClient'
import type {
  CreateExercisePayload,
  Exercise,
  ExerciseRunResult,
  ExerciseSubmission,
  UpdateExercisePayload,
} from '../entities/exercise'

export async function getLanguages(): Promise<{ builtin: string[]; extra: string[] }> {
  return apiRequest<{ builtin: string[]; extra: string[] }>('/exercises/languages')
}

export async function getExercise(id: string): Promise<Exercise> {
  return apiRequest<Exercise>(`/exercises/${encodeURIComponent(id)}`)
}

export async function createExercise(input: CreateExercisePayload): Promise<Exercise> {
  return apiRequest<Exercise>('/exercises', { method: 'POST', body: input })
}

export async function updateExercise(id: string, input: UpdateExercisePayload): Promise<Exercise> {
  return apiRequest<Exercise>(`/exercises/${encodeURIComponent(id)}`, { method: 'PATCH', body: input })
}

export async function deleteExercise(id: string): Promise<void> {
  await apiRequest(`/exercises/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Exécute le code et vérifie les tests sans rien enregistrer. */
export async function runExercise(id: string, code: string): Promise<ExerciseRunResult> {
  return apiRequest<ExerciseRunResult>(`/exercises/${encodeURIComponent(id)}/run`, {
    method: 'POST',
    body: { code },
  })
}

/** Exécute le code, vérifie les tests et enregistre la soumission. */
export async function submitExercise(id: string, code: string): Promise<ExerciseRunResult> {
  return apiRequest<ExerciseRunResult>(`/exercises/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    body: { code },
  })
}

export async function getMySubmissions(id: string): Promise<ExerciseSubmission[]> {
  return apiRequest<ExerciseSubmission[]>(`/exercises/${encodeURIComponent(id)}/submissions/mine`)
}

export async function getExerciseSubmissions(id: string): Promise<ExerciseSubmission[]> {
  return apiRequest<ExerciseSubmission[]>(`/exercises/${encodeURIComponent(id)}/submissions`)
}
