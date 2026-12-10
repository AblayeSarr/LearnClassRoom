import type { Request, Response } from 'express'

import { sendSuccess } from '../../shared/api-response.js'
import { BadRequestError, UnauthorizedError } from '../../shared/errors.js'

import { QuizService } from './quiz.service.js'

function requireAuth(request: Request) {
  if (!request.auth) throw new UnauthorizedError()
  return { userId: request.auth.userId, role: request.auth.role }
}

function param(request: Request, key: string): string {
  const validated = request.validated?.params as
    | Record<string, string>
    | undefined
  const raw = request.params as Record<string, unknown>
  const value = validated?.[key] ?? raw[key]
  if (typeof value !== 'string' || value.length === 0) {
    throw new BadRequestError(`Paramètre « ${key} » invalide.`)
  }
  return value
}

export class QuizController {
  constructor(private readonly service: QuizService = new QuizService()) {}

  listByLesson = async (request: Request, response: Response) => {
    const { role } = requireAuth(request)
    const lessonId = param(request, 'lessonId')
    const quizzes = await this.service.listByLesson(
      lessonId,
      role !== 'learner',
    )
    return sendSuccess(response, { quizzes })
  }

  show = async (request: Request, response: Response) => {
    requireAuth(request)
    const quiz = await this.service.getForLearner(param(request, 'id'))
    return sendSuccess(response, quiz)
  }

  showForEditor = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const quiz = await this.service.getForEditor(
      userId,
      role,
      param(request, 'id'),
    )
    return sendSuccess(response, quiz)
  }

  create = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const body = request.validated?.body as {
      lessonId: string
      title: string
      description?: string | null
      passScore?: number
      randomize?: boolean
      questionCount?: number | null
      isPublished?: boolean
      position?: number
      questionIds: string[]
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
      param(request, 'id'),
      body,
    )

    return sendSuccess(response, updated)
  }

  destroy = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const result = await this.service.remove(
      userId,
      role,
      param(request, 'id'),
    )
    return sendSuccess(response, result)
  }

  startAttempt = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const attempt = await this.service.startAttempt(userId, param(request, 'id'))
    return sendSuccess(response, attempt, 201)
  }

  submitAttempt = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const body = request.validated?.body as {
      answers: Record<string, number[]>
    }

    const result = await this.service.submitAttempt(
      userId,
      param(request, 'id'),
      param(request, 'attemptId'),
      body.answers,
    )

    return sendSuccess(response, result)
  }

  myAttempts = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const attempts = await this.service.listMyAttempts(userId)
    return sendSuccess(response, { attempts })
  }

  quizAttemptsMine = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const attempts = await this.service.listMyAttempts(
      userId,
      param(request, 'id'),
    )
    return sendSuccess(response, { attempts })
  }

  attemptsForManager = async (request: Request, response: Response) => {
    const { userId, role } = requireAuth(request)
    const attempts = await this.service.listAttemptsForManager(
      userId,
      role,
      param(request, 'id'),
    )
    return sendSuccess(response, { attempts })
  }

  resultsBySkill = async (request: Request, response: Response) => {
    const { userId } = requireAuth(request)
    const results = await this.service.resultsBySkill(userId)
    return sendSuccess(response, results)
  }
}
