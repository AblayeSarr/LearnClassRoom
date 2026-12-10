import type { CourseStatus } from './course'

export interface EnrollmentLesson {
  id: string
  moduleId: string
  title: string
  content: string | null
  position: number
}

export interface EnrollmentModule {
  id: string
  courseId: string
  title: string
  position: number
  lessons: EnrollmentLesson[]
}

export interface EnrollmentCourse {
  id: string
  title: string
  status: CourseStatus
  modules: EnrollmentModule[]
}

export interface LessonProgress {
  id: string
  lessonId: string
  completed: boolean
  completedAt: string | null
}

export interface Enrollment {
  id: string
  courseId: string
  learnerId: string
  createdAt: string
  updatedAt: string
  course: EnrollmentCourse
  lessonProgress: LessonProgress[]
}

export interface EnrollmentCreate {
  id: string
  course_id: string
  learner_id: string
  created_at: string
}

export interface ProgressResult {
  enrollment_id: string
  lesson_id: string
  completed: boolean
  completed_at: string | null
}

export interface CourseEnrollmentFilters {
  page: number
  perPage: number
  search?: string
  progress?: 'completed' | 'in_progress'
}

export interface CourseEnrollmentSummary {
  id: string
  createdAt: string
  learner?: { id: string; name: string; email: string }
  lessonProgress?: Array<{ id: string; lessonId?: string; completed: boolean }>
}
