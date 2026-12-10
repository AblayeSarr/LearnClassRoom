import type { Request, Response } from 'express'
import { z } from 'zod'
import { sendSuccess } from '../../shared/api-response.js'
import { LearningPathService } from './learning-path.service.js'

const service = new LearningPathService()

export const learningPathSlugParamsSchema = z.object({
  slug: z.enum(['frontend', 'backend', 'fullstack', 'mobile']),
})

export const LearningPathController = {
  async index(_request: Request, response: Response) {
    return sendSuccess(response, await service.list())
  },

  async show(request: Request, response: Response) {
    const { slug } = request.validated?.params as { slug: string }

    return sendSuccess(response, await service.show(slug))
  },
}
