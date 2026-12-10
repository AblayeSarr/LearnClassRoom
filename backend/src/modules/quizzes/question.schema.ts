import { z } from 'zod'

import { QUESTION_LEVELS, QUESTION_TYPES } from './question.model.js'

export const questionIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const questionOptionsSchema = z
  .array(z.string().trim().min(1).max(500))
  .min(2)
  .max(8)

export const questionCorrectOptionsSchema = z
  .array(z.coerce.number().int().min(0).max(7))
  .min(1)
  .max(8)

const questionFields = {
  technology: z.string().trim().min(1).max(50),
  skill: z.string().trim().min(1).max(150),
  level: z.enum(QUESTION_LEVELS).default('beginner'),
  type: z.enum(QUESTION_TYPES).default('single'),
  prompt: z.string().trim().min(5).max(5_000),
  options: questionOptionsSchema,
  correctOptions: questionCorrectOptionsSchema,
  explanation: z.string().trim().max(5_000).nullable().optional(),
  isActive: z.boolean().optional(),
}

export const createQuestionSchema = z.object(questionFields)

export const updateQuestionSchema = z
  .object({
    ...questionFields,
    technology: questionFields.technology.optional(),
    skill: questionFields.skill.optional(),
    level: z.enum(QUESTION_LEVELS).optional(),
    type: z.enum(QUESTION_TYPES).optional(),
    prompt: questionFields.prompt.optional(),
    options: questionOptionsSchema.optional(),
    correctOptions: questionCorrectOptionsSchema.optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: 'Au moins un champ doit être renseigné.' },
  )

export const listQuestionsQuerySchema = z.object({
  technology: z.string().trim().max(50).optional(),
  skill: z.string().trim().max(150).optional(),
  level: z.enum(QUESTION_LEVELS).optional(),
  include_inactive: z.enum(['true', 'false']).optional(),
})

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>
