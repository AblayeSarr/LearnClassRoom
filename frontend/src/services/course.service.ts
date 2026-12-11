import { apiRequest, apiRequestWithMeta } from './apiClient'
import type { Pagination } from '../entities/api'
import type {
  Course,
  CourseDetails,
  CourseFilters,
  CreateCoursePayload,
  CreateLessonPayload,
  CreateModulePayload,
  CourseLesson,
  CourseModule,
  ManagedCourseFilters,
  UpdateCoursePayload,
  UpdateLessonPayload,
  UpdateModulePayload,
} from '../entities/course'

export interface CourseListData {
  courses: Course[]
  pagination: Pagination
}

function buildParams(
  filters: CourseFilters | ManagedCourseFilters,
  extra?: Record<string, string>,
): URLSearchParams {
  const params = new URLSearchParams({
    page: String(filters.page),
    per_page: String(filters.perPage),
  })

  if (filters.search) params.set('search', filters.search)
  if ('level' in filters && filters.level) params.set('level', filters.level)
  if ('status' in filters && filters.status) params.set('status', filters.status)
  if ('track' in filters && filters.track) params.set('track', filters.track)
  if ('technology' in filters && filters.technology) {
    params.set('technology', filters.technology)
  }
  if ('domain' in filters && filters.domain) params.set('domain', filters.domain)

  for (const [key, value] of Object.entries(extra ?? {})) {
    params.set(key, value)
  }

  return params
}

export async function getCourses(
  filters: CourseFilters,
  signal?: AbortSignal,
): Promise<CourseListData> {
  const params = buildParams(filters, { status: 'published' })
  const result = await apiRequestWithMeta<CourseListData>(
    `/courses?${params.toString()}`,
    { signal, auth: false },
  )
  return result.data
}

export async function getCourseById(
  id: string,
  signal?: AbortSignal,
): Promise<CourseDetails> {
  return apiRequest<CourseDetails>(`/courses/${encodeURIComponent(id)}`, {
    signal,
    auth: false,
  })
}

export async function getManagedCourses(
  filters: ManagedCourseFilters,
  signal?: AbortSignal,
): Promise<CourseListData> {
  const params = buildParams(filters)
  const result = await apiRequestWithMeta<CourseListData>(
    `/courses/manage?${params.toString()}`,
    { signal },
  )
  return result.data
}

export async function getManagedCourseById(
  id: string,
  signal?: AbortSignal,
): Promise<CourseDetails> {
  return apiRequest<CourseDetails>(
    `/courses/manage/${encodeURIComponent(id)}`,
    { signal },
  )
}

export async function createCourse(
  input: CreateCoursePayload,
): Promise<Course> {
  return apiRequest<Course>('/courses', { method: 'POST', body: input })
}

export async function updateCourse(
  id: string,
  input: UpdateCoursePayload,
): Promise<Course> {
  return apiRequest<Course>(`/courses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  })
}

export async function deleteCourse(id: string): Promise<void> {
  await apiRequest(`/courses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function publishCourse(id: string): Promise<Course> {
  return apiRequest<Course>(`/courses/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
  })
}

export async function archiveCourse(id: string): Promise<Course> {
  return apiRequest<Course>(`/courses/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
  })
}

export async function createModule(
  courseId: string,
  input: CreateModulePayload,
): Promise<CourseModule> {
  return apiRequest<CourseModule>(
    `/courses/${encodeURIComponent(courseId)}/modules`,
    { method: 'POST', body: input },
  )
}

export async function updateModule(
  moduleId: string,
  input: UpdateModulePayload,
): Promise<CourseModule> {
  return apiRequest<CourseModule>(
    `/courses/modules/${encodeURIComponent(moduleId)}`,
    { method: 'PATCH', body: input },
  )
}

export async function deleteModule(moduleId: string): Promise<void> {
  await apiRequest(`/courses/modules/${encodeURIComponent(moduleId)}`, {
    method: 'DELETE',
  })
}

export async function createLesson(
  moduleId: string,
  input: CreateLessonPayload,
): Promise<CourseLesson> {
  return apiRequest<CourseLesson>(
    `/courses/modules/${encodeURIComponent(moduleId)}/lessons`,
    { method: 'POST', body: input },
  )
}

export async function updateLesson(
  lessonId: string,
  input: UpdateLessonPayload,
): Promise<CourseLesson> {
  return apiRequest<CourseLesson>(
    `/courses/lessons/${encodeURIComponent(lessonId)}`,
    { method: 'PATCH', body: input },
  )
}

export async function deleteLesson(lessonId: string): Promise<void> {
  await apiRequest(`/courses/lessons/${encodeURIComponent(lessonId)}`, {
    method: 'DELETE',
  })
}
