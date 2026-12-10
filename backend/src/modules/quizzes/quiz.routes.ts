import { Router } from 'express'

import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'

import { QuizController } from './quiz.controller.js'
import {
  attemptParamsSchema,
  createQuizSchema,
  lessonQuizzesParamsSchema,
  quizIdParamsSchema,
  submitQuizAttemptSchema,
  updateQuizSchema,
} from './quiz.schema.js'

export const quizzesRouter = Router()
const controller = new QuizController()

quizzesRouter.use(authenticate)

// Historique et résultats personnels.
quizzesRouter.get('/attempts/mine', asyncHandler(controller.myAttempts))
quizzesRouter.get('/results/by-skill', asyncHandler(controller.resultsBySkill))

// Liste des quiz d'une leçon.
quizzesRouter.get(
  '/lesson/:lessonId',
  validateParams(lessonQuizzesParamsSchema),
  asyncHandler(controller.listByLesson),
)

// Tentatives.
quizzesRouter.post(
  '/:id/attempts',
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.startAttempt),
)

quizzesRouter.post(
  '/:id/attempts/:attemptId/submit',
  validateParams(attemptParamsSchema),
  validateBody(submitQuizAttemptSchema),
  asyncHandler(controller.submitAttempt),
)

quizzesRouter.get(
  '/:id/attempts/mine',
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.quizAttemptsMine),
)

// Consultation d'un quiz (apprenant) et version éditeur.
quizzesRouter.get(
  '/:id/editor',
  authorize('admin', 'teacher'),
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.showForEditor),
)

quizzesRouter.get(
  '/:id',
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.show),
)

// Gestion par l'enseignant propriétaire ou un administrateur.
quizzesRouter.post(
  '/',
  authorize('admin', 'teacher'),
  validateBody(createQuizSchema),
  asyncHandler(controller.create),
)

quizzesRouter.patch(
  '/:id',
  authorize('admin', 'teacher'),
  validateParams(quizIdParamsSchema),
  validateBody(updateQuizSchema),
  asyncHandler(controller.update),
)

quizzesRouter.delete(
  '/:id',
  authorize('admin', 'teacher'),
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.destroy),
)

quizzesRouter.get(
  '/:id/attempts',
  authorize('admin', 'teacher'),
  validateParams(quizIdParamsSchema),
  asyncHandler(controller.attemptsForManager),
)
