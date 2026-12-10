import { z } from 'zod'



export const exerciseIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const lessonIdParamsSchema = z.object({
  lessonId: z.string().uuid(),
})

export const exerciseLanguageSchema = z.string().trim().min(1).max(50)

const testName = z.string().trim().max(200).optional()

export const exerciseTestSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('no_error'),
    name: testName,
  }),
  z.object({
    kind: z.literal('stdout'),
    name: testName,
    input: z.string().max(10_000).optional(),
    expected: z.string(),
    match: z.enum(['exact', 'trim', 'contains']).default('trim'),
  }),
  z.object({
    kind: z.literal('expression'),
    name: testName,
    expression: z.string().trim().min(1).max(10_000),
    expected: z.any(),
  }),
  z.object({
    kind: z.literal('function'),
    name: testName,
    functionName: z.string().trim().min(1).max(200),
    args: z.array(z.any()).default([]),
    expected: z.any(),
  }),
  z.object({
    kind: z.literal('html'),
    name: testName,
    selector: z.string().trim().min(1).max(500),
    count: z.coerce.number().int().min(0).optional(),
    text: z.string().max(2_000).optional(),
    textContains: z.string().max(2_000).optional(),
    attribute: z.string().trim().max(200).optional(),
    attributeValue: z.string().max(2_000).optional(),
  }),
  z.object({
    kind: z.literal('css'),
    name: testName,
    selector: z.string().trim().min(1).max(500),
    property: z.string().trim().min(1).max(200),
    value: z.string().max(1_000).optional(),
    valueContains: z.string().max(1_000).optional(),
  }),
])

export const exerciseTestsSchema = z.array(exerciseTestSchema).max(100)

export const createExerciseSchema = z.object({
  lessonId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  instructions: z.string().trim().max(10_000).nullable().optional(),
  language: exerciseLanguageSchema.default('javascript'),
  starterCode: z.string().max(50_000).nullable().optional(),
  previewHtml: z.string().max(50_000).nullable().optional(),
  tests: exerciseTestsSchema.default([]),
  position: z.coerce.number().int().min(0).default(0),
})

export const updateExerciseSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    instructions: z.string().trim().max(10_000).nullable().optional(),
    language: exerciseLanguageSchema.optional(),
    starterCode: z.string().max(50_000).nullable().optional(),
    previewHtml: z.string().max(50_000).nullable().optional(),
    tests: exerciseTestsSchema.optional(),
    position: z.coerce.number().int().min(0).optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.instructions !== undefined ||
      data.language !== undefined ||
      data.starterCode !== undefined ||
      data.previewHtml !== undefined ||
      data.tests !== undefined ||
      data.position !== undefined,
    {
      message: 'Au moins un champ doit être renseigné.',
    },
  )

export const runExerciseSchema = z.object({
  code: z.string().max(50_000),
})

export type CreateExerciseInput = z.infer<typeof createExerciseSchema>
export type UpdateExerciseInput = z.infer<typeof updateExerciseSchema>
export type ExerciseTestInput = z.infer<typeof exerciseTestSchema>
