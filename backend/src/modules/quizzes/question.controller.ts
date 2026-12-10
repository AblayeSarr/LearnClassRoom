import type { Request, Response } from 'express'

import { sendSuccess } from '../../shared/api-response.js'
import { BadRequestError, UnauthorizedError } from '../../shared/errors.js'

import { QuestionService } from './question.service.js'

function requireAuth(request: Request) {
  if (!request.auth) throw new UnauthorizedError()
  return { userId: request.auth.userId, role: request.auth.role }
}

function paramId(request: Request): string {
  const validated = request.validated?.params as { id?: string } | undefined
  const raw = request.params as Record<string, unknown>
  const id = validated?.id ?? raw.id
  if (typeof id !== 'string' || id.length === 0) {
    throw new BadRequestError('Identifiant invalide.')
  }
  return id
}

export class QuestionController {
  constructor(
    private readonly service: QuestionService = new QuestionService(),
  ) {}

  index = async (request: Request, response: Response) => {
    requireAuth(request)
    const query = (request.validated?.query ?? {}) as {
      technology?: string
      skill?: string
      level?: 'beginner' | 'intermediate' | 'advanced'
      include_inactive?: 'true' | 'false'
    }

    const questions = await this.service.list({
      technology: query.technology,
      skill: query.skill,
      level: query.level,
      activeOnly: query.include_inactive !== 'true',
    })

    return sendSuccess(response, { questions })
  }

  show = async (request: Request, response: Response) => {
    requireAuth(request)
    const question = await this.service.show(paramId(request))
    return sendSuccess(response, question)
  }

  create = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const body = request.validated?.body as {
      technology: string
      skill: string
      level?: 'beginner' | 'intermediate' | 'advanced'
      type?: 'single' | 'multiple'
      prompt: string
      options: string[]
      correctOptions: number[]
      explanation?: string | null
      isActive?: boolean
    }

    const created = await this.service.create(userId, role, body)
    return sendSuccess(response, created, 201)
  }

  update = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const body = request.validated?.body as Record<string, unknown>

    const updated = await this.service.update(
      userId,
      role,
      paramId(request),
      body,
    )

    return sendSuccess(response, updated)
  }

  destroy = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const result = await this.service.remove(userId, role, paramId(request))
    return sendSuccess(response, result)
  }
}
