import { Router } from 'express'

import { authenticate, authorize } from '../../middlewares/authenticate.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'

import { QuestionController } from './question.controller.js'
import {
  createQuestionSchema,
  listQuestionsQuerySchema,
  questionIdParamsSchema,
  updateQuestionSchema,
} from './question.schema.js'

export const questionsRouter = Router()
const controller = new QuestionController()

questionsRouter.use(authenticate)
questionsRouter.use(authorize('admin', 'teacher'))

questionsRouter.get(
  '/',
  validateQuery(listQuestionsQuerySchema),
  asyncHandler(controller.index),
)

questionsRouter.post(
  '/',
  validateBody(createQuestionSchema),
  asyncHandler(controller.create),
)

questionsRouter.get(
  '/:id',
  validateParams(questionIdParamsSchema),
  asyncHandler(controller.show),
)

questionsRouter.patch(
  '/:id',
  validateParams(questionIdParamsSchema),
  validateBody(updateQuestionSchema),
  asyncHandler(controller.update),
)

questionsRouter.delete(
  '/:id',
  validateParams(questionIdParamsSchema),
  asyncHandler(controller.destroy),
)
