import type { Request, Response } from 'express'

import { sendSuccess } from '../../shared/api-response.js'
import { BadRequestError, UnauthorizedError } from '../../shared/errors.js'

import { ExerciseService } from './exercise.service.js'

function requireAuth(request: Request): { userId: string; role: 'admin' | 'teacher' | 'learner' } {
  if (!request.auth) throw new UnauthorizedError()
  return { userId: request.auth.userId, role: request.auth.role }
}

export class ExerciseController {
  constructor(private readonly service: ExerciseService = new ExerciseService()) {}

  // ============================================
  // CRUD (enseignant / admin)
  // ============================================

  show = async (request: Request, response: Response) => {
    const id = paramId(request)
    const exercise = await this.service.get(id)
    return sendSuccess(response, exercise.toSafeJSON())
  }

  create = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const body = request.validated?.body as {
      lessonId: string
      title: string
      instructions?: string | null
      language?: 'html' | 'css' | 'javascript' | 'typescript' | 'python' | 'php'
      starterCode?: string | null
      previewHtml?: string | null
      tests?: unknown[]
      position?: number
    }

    const created = await this.service.create(userId, role, {
      lessonId: body.lessonId,
      title: body.title,
      instructions: body.instructions ?? null,
      language: body.language,
      starterCode: body.starterCode ?? null,
      previewHtml: body.previewHtml ?? null,
      tests: body.tests as never,
      position: body.position,
    })

    return sendSuccess(response, created, 201)
  }

  update = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const id = paramId(request)
    const body = request.validated?.body as Record<string, unknown>

    const updated = await this.service.update(userId, role, id, body as never)
    return sendSuccess(response, updated)
  }

  destroy = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const id = paramId(request)
    const result = await this.service.remove(userId, role, id)
    return sendSuccess(response, result)
  }

  // ============================================
  // Exécution & correction automatique (apprenant)
  // ============================================

  run = async (request: Request, response: Response) => {
    requireAuth(request)
    const id = paramId(request)
    const code = readCode(request)
    const result = await this.service.run(id, code)
    return sendSuccess(response, result)
  }

  submit = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const id = paramId(request)
    const code = readCode(request)
    const result = await this.service.submit(userId, id, code)
    return sendSuccess(response, result)
  }

  // ============================================
  // Soumissions
  // ============================================

  listSubmissions = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const id = paramId(request)
    const submissions = await this.service.listSubmissions(userId, role, id)
    return sendSuccess(response, submissions)
  }

  listMySubmissions = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const id = paramId(request)
    const submissions = await this.service.listMySubmissions(userId, id)
    return sendSuccess(response, submissions)
  }
}

function paramId(request: Request): string {
  const validated = request.validated?.params as { id?: string } | undefined
  const raw = request.params as Record<string, unknown>
  const id = validated?.id ?? raw.id
  if (typeof id !== 'string' || id.length === 0) throw new BadRequestError('Identifiant invalide.')
  return id
}

function readCode(request: Request): string {
  const body = request.validated?.body as { code?: string } | undefined
  const rawBody = request.body as { code?: string } | undefined
  const code = body?.code ?? rawBody?.code
  if (typeof code !== 'string') throw new BadRequestError('Le code est requis.')
  return code
}
