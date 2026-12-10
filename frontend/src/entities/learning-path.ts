import type { Course } from './course'

export type LearningPathSlug = 'frontend' | 'backend' | 'fullstack' | 'mobile'

export interface LearningPathCourse extends Course {
  position: number
  is_required: boolean
}

export interface LearningPath {
  id: string
  slug: LearningPathSlug
  title: string
  description: string | null
  prerequisites: string[]
  skills: string[]
  objectives: string[]
  technologies: string[]
  position: number
  created_at: string
  updated_at: string
  courses: LearningPathCourse[]
}
