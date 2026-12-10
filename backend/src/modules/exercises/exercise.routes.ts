import { Router } from 'express'

import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { sendSuccess } from '../../shared/api-response.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'

import { ExerciseController } from './exercise.controller.js'
import { EXERCISE_LANGUAGES } from './exercise.model.js'
import { listExtraLanguages } from './exercise-runner.service.js'
import {
  createExerciseSchema,
  exerciseIdParamsSchema,
  runExerciseSchema,
  updateExerciseSchema,
} from './exercise.schema.js'

export const exercisesRouter = Router()

const controller = new ExerciseController()

// Tout nécessite une authentification (l'exécution de code est protégée).
exercisesRouter.use(authenticate)

// ============================================
// Exécution & correction automatique
// ============================================

exercisesRouter.post(
  '/:id/run',
  validateParams(exerciseIdParamsSchema),
  validateBody(runExerciseSchema),
  asyncHandler(controller.run),
)

exercisesRouter.post(
  '/:id/submit',
  validateParams(exerciseIdParamsSchema),
  validateBody(runExerciseSchema),
  asyncHandler(controller.submit),
)

exercisesRouter.get(
  '/:id/submissions/mine',
  validateParams(exerciseIdParamsSchema),
  asyncHandler(controller.listMySubmissions),
)

// ============================================
// Lecture
// ============================================

exercisesRouter.get('/languages', (_request, response) => {
  return sendSuccess(response, { builtin: EXERCISE_LANGUAGES, extra: listExtraLanguages() })
})

exercisesRouter.get(
  '/:id',
  validateParams(exerciseIdParamsSchema),
  asyncHandler(controller.show),
)

// ============================================
// Enseignant / admin
// ============================================

exercisesRouter.use(authorize('admin', 'teacher'))

exercisesRouter.post(
  '/',
  validateBody(createExerciseSchema),
  asyncHandler(controller.create),
)

exercisesRouter.patch(
  '/:id',
  validateParams(exerciseIdParamsSchema),
  validateBody(updateExerciseSchema),
  asyncHandler(controller.update),
)

exercisesRouter.delete(
  '/:id',
  validateParams(exerciseIdParamsSchema),
  asyncHandler(controller.destroy),
)

exercisesRouter.get(
  '/:id/submissions',
  validateParams(exerciseIdParamsSchema),
  asyncHandler(controller.listSubmissions),
)
