import { z } from 'zod'

export const quizIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const attemptParamsSchema = z.object({
  id: z.string().uuid(),
  attemptId: z.string().uuid(),
})

export const lessonQuizzesParamsSchema = z.object({
  lessonId: z.string().uuid(),
})

const questionIdsSchema = z
  .array(z.string().uuid())
  .min(1)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'Les questions doivent être uniques.',
  })

const quizFields = {
  lessonId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5_000).nullable().optional(),
  passScore: z.coerce.number().int().min(0).max(100).default(60),
  randomize: z.boolean().default(true),
  questionCount: z.coerce.number().int().min(1).max(100).nullable().optional(),
  isPublished: z.boolean().default(true),
  position: z.coerce.number().int().min(0).default(0),
  questionIds: questionIdsSchema,
}

export const createQuizSchema = z.object(quizFields)

export const updateQuizSchema = z
  .object({
    title: quizFields.title.optional(),
    description: quizFields.description,
    passScore: z.coerce.number().int().min(0).max(100).optional(),
    randomize: z.boolean().optional(),
    questionCount: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .nullable()
      .optional(),
    isPublished: z.boolean().optional(),
    position: z.coerce.number().int().min(0).optional(),
    questionIds: questionIdsSchema.optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: 'Au moins un champ doit être renseigné.' },
  )

export const submitQuizAttemptSchema = z.object({
  answers: z.record(
    z.string().uuid(),
    z.array(z.coerce.number().int().min(0).max(7)).max(8),
  ),
})

export type CreateQuizInput = z.infer<typeof createQuizSchema>
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>
