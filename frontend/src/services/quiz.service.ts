import { apiRequest } from './apiClient'
import type {
  CreateQuizPayload,
  LearnerQuiz,
  QuizAttempt,
  QuizEditorDetails,
  QuizSummary,
  SkillStats,
  StartQuizAttemptResult,
  SubmitQuizAttemptResult,
  UpdateQuizPayload,
} from '../entities/quiz'

export async function getLessonQuizzes(
  lessonId: string,
  signal?: AbortSignal,
): Promise<QuizSummary[]> {
  const data = await apiRequest<{ quizzes: QuizSummary[] }>(
    `/quizzes/lesson/${encodeURIComponent(lessonId)}`,
    { signal },
  )
  return data.quizzes ?? []
}

export async function getQuiz(
  id: string,
  signal?: AbortSignal,
): Promise<LearnerQuiz> {
  return apiRequest<LearnerQuiz>(`/quizzes/${encodeURIComponent(id)}`, {
    signal,
  })
}

export async function getQuizForEditor(
  id: string,
  signal?: AbortSignal,
): Promise<QuizEditorDetails> {
  return apiRequest<QuizEditorDetails>(
    `/quizzes/${encodeURIComponent(id)}/editor`,
    { signal },
  )
}

export async function createQuiz(
  input: CreateQuizPayload,
): Promise<QuizEditorDetails> {
  return apiRequest<QuizEditorDetails>('/quizzes', {
    method: 'POST',
    body: input,
  })
}

export async function updateQuiz(
  id: string,
  input: UpdateQuizPayload,
): Promise<QuizEditorDetails> {
  return apiRequest<QuizEditorDetails>(
    `/quizzes/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: input },
  )
}

export async function deleteQuiz(id: string): Promise<void> {
  await apiRequest(`/quizzes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function startQuizAttempt(
  id: string,
): Promise<StartQuizAttemptResult> {
  return apiRequest<StartQuizAttemptResult>(
    `/quizzes/${encodeURIComponent(id)}/attempts`,
    { method: 'POST' },
  )
}

export async function submitQuizAttempt(
  id: string,
  attemptId: string,
  answers: Record<string, number[]>,
): Promise<SubmitQuizAttemptResult> {
  return apiRequest<SubmitQuizAttemptResult>(
    `/quizzes/${encodeURIComponent(id)}/attempts/${encodeURIComponent(attemptId)}/submit`,
    { method: 'POST', body: { answers } },
  )
}

export async function getMyQuizAttempts(
  signal?: AbortSignal,
): Promise<QuizAttempt[]> {
  const data = await apiRequest<{ attempts: QuizAttempt[] }>(
    '/quizzes/attempts/mine',
    { signal },
  )
  return data.attempts ?? []
}

export async function getQuizAttemptsMine(
  quizId: string,
  signal?: AbortSignal,
): Promise<QuizAttempt[]> {
  const data = await apiRequest<{ attempts: QuizAttempt[] }>(
    `/quizzes/${encodeURIComponent(quizId)}/attempts/mine`,
    { signal },
  )
  return data.attempts ?? []
}

export async function getQuizAttempts(
  quizId: string,
  signal?: AbortSignal,
): Promise<QuizAttempt[]> {
  const data = await apiRequest<{ attempts: QuizAttempt[] }>(
    `/quizzes/${encodeURIComponent(quizId)}/attempts`,
    { signal },
  )
  return data.attempts ?? []
}

export async function getMySkillResults(
  signal?: AbortSignal,
): Promise<SkillStats> {
  return apiRequest<SkillStats>('/quizzes/results/by-skill', { signal })
}
