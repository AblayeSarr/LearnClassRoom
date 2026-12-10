import { z } from 'zod'

export const createLiveSchema = z.object({
  title: z.string().trim().min(1).max(150),
  courseId: z.string().uuid(),
  accessMode: z.enum([
    'enrolled_only',
    'public',
    'public_waiting_room',
  ]),
  scheduledAt: z.string().datetime({ offset: true }),
  duration: z.coerce.number().int().min(5).max(480),
})

export const listEndedLivesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(8),
  search: z.string().trim().min(1).max(100).optional(),
  duration: z.enum(['short', 'medium', 'long']).optional(),
  sort: z.enum(['date_desc', 'date_asc']).default('date_desc'),
})

export type ListEndedLivesQuery = z.infer<typeof listEndedLivesSchema>

export const publicJoinParamsSchema = z.object({
  slug: z.string().trim().min(1),
})

export const publicJoinBodySchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(254),
})

export const liveIdParamsSchema = z.object({
  liveId: z.string().uuid(),
})
export const sessionIdParamsSchema = z.object({
  sessionId: z.string().uuid(),
})
export const participantParamsSchema = z.object({
  liveId: z.string().uuid(),
  participantId: z.string().uuid(),
})

export const publicParticipantParamsSchema = z.object({
  participantId: z.string().uuid(),
})

export const participantTokenBodySchema = z.object({
  ticket: z.string().trim().min(1).max(256),
})

