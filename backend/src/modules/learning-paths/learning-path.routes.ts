import { Router } from 'express'
import { validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import {
  LearningPathController,
  learningPathSlugParamsSchema,
} from './learning-path.controller.js'

export const learningPathsRouter = Router()

learningPathsRouter.get(
  '/',
  asyncHandler(LearningPathController.index),
)

learningPathsRouter.get(
  '/:slug',
  validateParams(learningPathSlugParamsSchema),
  asyncHandler(LearningPathController.show),
)
