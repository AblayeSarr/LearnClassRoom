export type CourseLevel = 'beginner' | 'intermediate' | 'advanced'
export type CourseStatus = 'draft' | 'published' | 'archived'
export type CourseTrack = 'frontend' | 'backend' | 'fullstack' | 'mobile'
export type CourseDomain = 'web' | 'data' | 'design' | 'productivite'

export interface CourseLearningPathSummary {
  id: string
  slug: CourseTrack
  title: string
}

export interface CourseCreator {
  id: string
  name: string
  role: 'admin' | 'teacher' | 'learner'
}

export interface Course {
  id: string
  title: string
  description: string | null
  status: CourseStatus
  level: CourseLevel
  published_at: string | null
  creator_id: string | null
  image_url: string | null
  technologies?: string[]
  skills?: string[]
  objectives?: string[]
  prerequisites?: string[]
  learning_paths?: CourseLearningPathSummary[]
  creator?: CourseCreator | null
  created_at: string
  updated_at: string
}

export interface CourseLesson {
  id: string
  module_id: string
  title: string
  content: string | null
  position: number
  created_at?: string
  updated_at?: string
  deleted_at?: string | null
  exercises?: import('./exercise').Exercise[]
  quizzes?: import('./quiz').QuizSummary[]
}

export interface CourseModule {
  id: string
  course_id: string
  title: string
  description?: string | null
  position: number
  lessons: CourseLesson[]
  created_at?: string
  updated_at?: string
}

export interface CourseDetails extends Course {
  modules: CourseModule[]
}

export interface CourseFilters {
  page: number
  perPage: number
  search?: string
  level?: CourseLevel
  track?: CourseTrack
  technology?: string
  domain?: CourseDomain
}

export interface ManagedCourseFilters {
  page: number
  perPage: number
  search?: string
  status?: CourseStatus
  level?: CourseLevel
  track?: CourseTrack
  technology?: string
}

export interface CreateCoursePayload {
  title: string
  description?: string
  status?: CourseStatus
  level?: CourseLevel
  imageUrl?: string | null
  technologies?: string[]
  skills?: string[]
  objectives?: string[]
  prerequisites?: string[]
}

export interface UpdateCoursePayload {
  title?: string
  description?: string
  status?: CourseStatus
  level?: CourseLevel
  imageUrl?: string | null
  technologies?: string[] | null
  skills?: string[] | null
  objectives?: string[] | null
  prerequisites?: string[] | null
}

export interface CreateModulePayload {
  title: string
  description?: string | null
  position?: number
}

export interface UpdateModulePayload {
  title?: string
  description?: string | null
  position?: number
}

export interface CreateLessonPayload {
  title: string
  content?: string
  position?: number
}

export interface UpdateLessonPayload {
  title?: string
  content?: string | null
  position?: number
}
