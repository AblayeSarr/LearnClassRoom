
import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const moduleIdParamsSchema = z.object({
  moduleId: z.string().uuid(),
})

export const lessonIdParamsSchema = z.object({
  lessonId: z.string().uuid(),
})

const stringListSchema = z
  .array(z.string().trim().min(1).max(300))
  .max(50)

export const listCoursesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  track: z.enum(['frontend', 'backend', 'fullstack', 'mobile']).optional(),
  technology: z.string().trim().max(50).optional(),
  domain: z.enum(['web', 'data', 'design', 'productivite']).optional(),
})

export const createCourseSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  imageUrl: z.string().trim().max(1_000_000).nullable().optional(),
  technologies: stringListSchema.optional(),
  skills: stringListSchema.optional(),
  objectives: stringListSchema.optional(),
  prerequisites: stringListSchema.optional(),
})

export const updateCourseSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  imageUrl: z.string().trim().max(1_000_000).nullable().optional(),
  technologies: stringListSchema.nullable().optional(),
  skills: stringListSchema.nullable().optional(),
  objectives: stringListSchema.nullable().optional(),
  prerequisites: stringListSchema.nullable().optional(),
})

export const createModuleSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional(),
  position: z.coerce.number().int().min(0).default(0),
})

export const updateModuleSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  position: z.coerce.number().int().min(0).optional(),
}).refine(
  (data) =>
    data.title !== undefined ||
    data.description !== undefined ||
    data.position !== undefined,
  {
    message: 'Au moins un champ doit être renseigné.',
  },
)

export const createLessonSchema = z.object({
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().max(10000).optional(),
  position: z.coerce.number().int().min(0).default(0),
})

export const updateLessonSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  content: z.string().trim().max(10000).nullable().optional(),
  position: z.coerce.number().int().min(0).optional(),
}).refine(
  (data) =>
    data.title !== undefined ||
    data.content !== undefined ||
    data.position !== undefined,
  {
    message: 'Au moins un champ doit être renseigné.',
  },
)

export type CreateCourseInput = z.infer<typeof createCourseSchema>
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>
export type CreateModuleInput = z.infer<typeof createModuleSchema>
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>
export type CreateLessonInput = z.infer<typeof createLessonSchema>
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>
