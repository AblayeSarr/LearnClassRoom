
import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import {
validateParams,
} from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { EnrollmentController } from './enrollment.controller.js'
import { progressParamsSchema } from './enrollment.schema.js'

export const enrollmentsRouter = Router()

enrollmentsRouter.use(authenticate)

enrollmentsRouter.get(
  '/me',
  authorize('learner'),
  asyncHandler(EnrollmentController.getMyEnrollments),
)

enrollmentsRouter.put(
  '/:enrollmentId/lessons/:lessonId/progress',
  authorize('learner'),
  validateParams(progressParamsSchema),
  asyncHandler(EnrollmentController.updateLessonProgress),
)
