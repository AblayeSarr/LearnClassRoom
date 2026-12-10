import { apiRequest } from './apiClient'
import type {
  CreateQuestionPayload,
  Question,
  QuestionLevel,
  UpdateQuestionPayload,
} from '../entities/quiz'

export interface QuestionFilters {
  technology?: string
  skill?: string
  level?: QuestionLevel
  includeInactive?: boolean
}

export async function getQuestions(
  filters: QuestionFilters = {},
  signal?: AbortSignal,
): Promise<Question[]> {
  const params = new URLSearchParams()

  if (filters.technology) params.set('technology', filters.technology)
  if (filters.skill) params.set('skill', filters.skill)
  if (filters.level) params.set('level', filters.level)
  if (filters.includeInactive) params.set('include_inactive', 'true')

  const query = params.toString()
  const data = await apiRequest<{ questions: Question[] }>(
    `/questions${query ? `?${query}` : ''}`,
    { signal },
  )

  return data.questions ?? []
}

export async function createQuestion(
  input: CreateQuestionPayload,
): Promise<Question> {
  return apiRequest<Question>('/questions', { method: 'POST', body: input })
}

export async function updateQuestion(
  id: string,
  input: UpdateQuestionPayload,
): Promise<Question> {
  return apiRequest<Question>(`/questions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  })
}

export async function deleteQuestion(id: string): Promise<void> {
  await apiRequest(`/questions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
