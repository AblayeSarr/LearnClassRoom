import { Router } from 'express'

import {
  authenticate,
  authorize,
} from '../../middlewares/authenticate.js'

import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.js'

import { asyncHandler } from '../../shared/async-handler.js'

import {
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  courseIdParamsSchema,
  lessonIdParamsSchema,
  listCoursesSchema,
  moduleIdParamsSchema,
  updateCourseSchema,
  updateLessonSchema,
  updateModuleSchema,
} from './course.schema.js'

import { CourseController } from './course.controller.js'

import {
  enrollParamsSchema,
  enrollLearnerBodySchema,
  listCourseEnrollmentsSchema,
} from '../enrollments/enrollment.schema.js'

import { EnrollmentController } from '../enrollments/enrollment.controller.js'

export const coursesRouter = Router()

// ============================================
// CATALOGUE PUBLIC
// ============================================

coursesRouter.get(
  '/',
  validateQuery(listCoursesSchema),
  asyncHandler(CourseController.index),
)

// ============================================
// GESTION DES COURS
// Ces routes doivent être avant /:id.
// ============================================

coursesRouter.get(
  '/manage',
  authenticate,
  authorize('admin', 'teacher'),
  validateQuery(listCoursesSchema),
  asyncHandler(CourseController.managedIndex),
)

coursesRouter.get(
  '/manage/:id',
  authenticate,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.managedShow),
)

// ============================================
// DÉTAIL PUBLIC
// ============================================

coursesRouter.get(
  '/:id',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.show),
)

// ============================================
// INSCRIPTION D'UN APPRENANT
// ============================================

coursesRouter.post(
  '/:courseId/enroll',
  authenticate,
  authorize('learner'),
  validateParams(enrollParamsSchema),
  asyncHandler(EnrollmentController.enroll),
)

// ============================================
// ROUTES PROTÉGÉES ADMIN / ENSEIGNANT
// ============================================

coursesRouter.use(
  authenticate,
  authorize('admin', 'teacher'),
)

// Inscriptions des apprenants

coursesRouter.post(
  '/:courseId/enrollments',
  validateParams(enrollParamsSchema),
  validateBody(enrollLearnerBodySchema),
  asyncHandler(EnrollmentController.enrollByStaff),
)

coursesRouter.get(
  '/:courseId/enrollments',
  validateParams(enrollParamsSchema),
  validateQuery(listCourseEnrollmentsSchema),
  asyncHandler(EnrollmentController.getCourseEnrollments),
)

// Création et gestion des cours

coursesRouter.post(
  '/',
  validateBody(createCourseSchema),
  asyncHandler(CourseController.create),
)

coursesRouter.patch(
  '/:id',
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(CourseController.update),
)

coursesRouter.delete(
  '/:id',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.destroy),
)

coursesRouter.post(
  '/:id/publish',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.publish),
)

coursesRouter.post(
  '/:id/archive',
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.archive),
)

// Gestion des modules

coursesRouter.post(
  '/:id/modules',
  validateParams(courseIdParamsSchema),
  validateBody(createModuleSchema),
  asyncHandler(CourseController.addModule),
)

coursesRouter.patch(
  '/modules/:moduleId',
  validateParams(moduleIdParamsSchema),
  validateBody(updateModuleSchema),
  asyncHandler(CourseController.updateModule),
)

coursesRouter.delete(
  '/modules/:moduleId',
  validateParams(moduleIdParamsSchema),
  asyncHandler(CourseController.deleteModule),
)

// Gestion des leçons

coursesRouter.post(
  '/modules/:moduleId/lessons',
  validateParams(moduleIdParamsSchema),
  validateBody(createLessonSchema),
  asyncHandler(CourseController.addLesson),
)

coursesRouter.patch(
  '/lessons/:lessonId',
  validateParams(lessonIdParamsSchema),
  validateBody(updateLessonSchema),
  asyncHandler(CourseController.updateLesson),
)

coursesRouter.delete(
  '/lessons/:lessonId',
  validateParams(lessonIdParamsSchema),
  asyncHandler(CourseController.deleteLesson),
)