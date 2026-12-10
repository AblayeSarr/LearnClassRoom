
import { z } from 'zod'

export const enrollParamsSchema = z.object({
  courseId: z.string().uuid(),
})

export type EnrollParams = z.infer<typeof enrollParamsSchema>

export const enrollLearnerBodySchema = z.object({
  learnerId: z.string().uuid(),
})

export type EnrollLearnerBody = z.infer<typeof enrollLearnerBodySchema>

export const progressParamsSchema = z.object({
  enrollmentId: z.string().uuid(),
  lessonId: z.string().uuid(),
})

export type ProgressParams = z.infer<typeof progressParamsSchema>


export const listCourseEnrollmentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  progress: z.enum(['completed', 'in_progress']).optional(),
})

export type ListCourseEnrollmentsQuery = z.infer<
  typeof listCourseEnrollmentsSchema
>
