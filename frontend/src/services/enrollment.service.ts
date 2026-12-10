import { apiRequest } from './apiClient'
import type { Pagination } from '../entities/api'
import type {
  CourseEnrollmentFilters,
  CourseEnrollmentSummary,
  Enrollment,
  EnrollmentCreate,
  ProgressResult,
} from '../entities/enrollment'

export async function getMyEnrollments(
  signal?: AbortSignal,
): Promise<Enrollment[]> {
  return apiRequest<Enrollment[]>('/enrollments/me', { signal })
}

export async function completeLesson(
  enrollmentId: string,
  lessonId: string,
): Promise<ProgressResult> {
  return apiRequest<ProgressResult>(
    `/enrollments/${encodeURIComponent(enrollmentId)}/lessons/${encodeURIComponent(lessonId)}/progress`,
    { method: 'PUT' },
  )
}

export async function enrollToCourse(
  courseId: string,
): Promise<EnrollmentCreate> {
  return apiRequest<EnrollmentCreate>(
    `/courses/${encodeURIComponent(courseId)}/enroll`,
    { method: 'POST' },
  )
}

export async function enrollLearner(
  courseId: string,
  learnerId: string,
): Promise<EnrollmentCreate> {
  return apiRequest<EnrollmentCreate>(
    `/courses/${encodeURIComponent(courseId)}/enrollments`,
    { method: 'POST', body: { learnerId } },
  )
}

export async function getCourseEnrollments(
  courseId: string,
  filters: CourseEnrollmentFilters,
  signal?: AbortSignal,
): Promise<{
  enrollments: CourseEnrollmentSummary[]
  pagination: Pagination
}> {
  const params = new URLSearchParams({
    page: String(filters.page),
    per_page: String(filters.perPage),
  })

  if (filters.search) params.set('search', filters.search)
  if (filters.progress) params.set('progress', filters.progress)

  return apiRequest(
    `/courses/${encodeURIComponent(courseId)}/enrollments?${params.toString()}`,
    { signal },
  )
}
