import { apiRequest } from './apiClient'
import type { LearningPath } from '../entities/learning-path'

interface LearningPathListData {
  paths: LearningPath[]
}

export async function getLearningPaths(
  signal?: AbortSignal,
): Promise<LearningPath[]> {
  const result = await apiRequest<LearningPathListData>('/learning-paths', {
    signal,
    auth: false,
  })

  return result.paths ?? []
}

export async function getLearningPathBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<LearningPath> {
  return apiRequest<LearningPath>(
    `/learning-paths/${encodeURIComponent(slug)}`,
    { signal, auth: false },
  )
}
