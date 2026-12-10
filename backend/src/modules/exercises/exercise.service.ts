import type { IAuthAuditRepository } from '../auth/auth-audit.repository.js'
import { AuthAuditRepository } from '../auth/auth-audit.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import { CourseRepository } from '../courses/course.repository.js'
import type { Course } from '../courses/course.model.js'
import type { UserRole } from '../users/user.model.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { ForbiddenError, NotFoundError } from '../../shared/errors.js'

import type { Exercise } from './exercise.model.js'
import { ExerciseRunnerService, type ExerciseRunResult } from './exercise-runner.service.js'
import {
  ExerciseRepository,
  type CreateExerciseRecord,
  type IExerciseRepository,
  type UpdateExerciseRecord,
} from './exercise.repository.js'

export interface ExerciseServiceDeps {
  exercises?: IExerciseRepository
  courses?: ICourseRepository
  audit?: IAuthAuditRepository
  runner?: ExerciseRunnerService
  enrollments?: IEnrollmentRepository
}

export class ExerciseService {
  private readonly exercises: IExerciseRepository
  private readonly courses: ICourseRepository
  private readonly audit: IAuthAuditRepository
  private readonly runner: ExerciseRunnerService
  private readonly enrollments: IEnrollmentRepository

  constructor(deps: ExerciseServiceDeps = {}) {
    this.exercises = deps.exercises ?? new ExerciseRepository()
    this.courses = deps.courses ?? new CourseRepository()
    this.audit = deps.audit ?? new AuthAuditRepository()
    this.runner = deps.runner ?? new ExerciseRunnerService()
    this.enrollments = deps.enrollments ?? new EnrollmentRepository()
  }

  // ---------------- CRUD ----------------

  async get(id: string): Promise<Exercise> {
    return this.requireExercise(id)
  }

  async create(actorId: string, role: UserRole, input: CreateExerciseRecord) {
    await this.assertCanManageLesson(actorId, role, input.lessonId)

    const exercise = await this.exercises.create(input)

    await this.recordAudit(actorId, 'exercise.created', {
      exercise_id: exercise.id,
      lesson_id: exercise.lessonId,
      title: exercise.title,
      language: exercise.language,
    })

    return exercise.toSafeJSON()
  }

  async update(actorId: string, role: UserRole, id: string, input: UpdateExerciseRecord) {
    const exercise = await this.requireExercise(id)
    await this.assertCanManageLesson(actorId, role, exercise.lessonId)

    const updated = await this.exercises.update(id, input)
    if (!updated) throw new NotFoundError('Exercice introuvable.')

    await this.recordAudit(actorId, 'exercise.updated', {
      exercise_id: id,
      lesson_id: exercise.lessonId,
      changes: input,
    })

    return updated.toSafeJSON()
  }

  async remove(actorId: string, role: UserRole, id: string) {
    const exercise = await this.requireExercise(id)
    await this.assertCanManageLesson(actorId, role, exercise.lessonId)

    const deleted = await this.exercises.delete(id)
    if (!deleted) throw new NotFoundError('Exercice introuvable.')

    await this.recordAudit(actorId, 'exercise.deleted', {
      exercise_id: id,
      lesson_id: exercise.lessonId,
    })

    return { message: 'Exercice supprimé.' }
  }

  // ---------------- Exécution & correction automatique ----------------

  /** Exécute le code sans rien enregistrer. */
  async run(id: string, code: string): Promise<ExerciseRunResult> {
    const exercise = await this.requireExercise(id)
    return this.runner.run(exercise, code)
  }

  /** Exécute le code, vérifie les tests et enregistre la soumission. */
  async submit(userId: string, id: string, code: string) {
    const exercise = await this.requireExercise(id)
    const result = await this.runner.run(exercise, code)

    const submission = await this.exercises.createSubmission({
      exerciseId: id,
      userId,
      code,
      passed: result.all_passed,
      results: result,
    })

    // Sa progression est mise à jour selon le résultat.
    let progress: { lesson_id: string; completed: boolean; completed_at: Date | null } | null = null
    try {
      progress = await this.updateLessonProgressOnSuccess(userId, exercise.lessonId, result.all_passed)
    } catch {
      // Une erreur de mise à jour de progression ne bloque pas la soumission.
    }

    return { ...result, submission_id: submission.id, progress }
  }

  /**
   * Marque la leçon comme terminée pour l'apprenant inscrit
   * lorsqu'il réussit tous les tests.
   */
  private async updateLessonProgressOnSuccess(
    userId: string,
    lessonId: string,
    allPassed: boolean,
  ): Promise<{ lesson_id: string; completed: boolean; completed_at: Date | null } | null> {
    if (!allPassed) return null

    const lesson = await this.courses.findLessonById(lessonId)
    if (!lesson) return null

    const course = await this.courses.findCourseByModuleId(lesson.moduleId)
    if (!course) return null

    const enrollment = await this.enrollments.findByCourseAndLearner(course.id, userId)
    if (!enrollment) return null

    const progress = await this.enrollments.updateLessonProgress(enrollment.id, lessonId)

    return {
      lesson_id: progress.lessonId,
      completed: progress.completed,
      completed_at: progress.completedAt,
    }
  }

  // ---------------- Soumissions ----------------

  async listSubmissions(actorId: string, role: UserRole, id: string) {
    const exercise = await this.requireExercise(id)
    await this.assertCanManageLesson(actorId, role, exercise.lessonId)
    const submissions = await this.exercises.listSubmissions(id)
    return submissions.map((s) => s.toSafeJSON())
  }

  async listMySubmissions(userId: string, id: string) {
    await this.requireExercise(id)
    const submissions = await this.exercises.listUserSubmissions(id, userId)
    return submissions.map((s) => s.toSafeJSON())
  }

  // ---------------- Interne ----------------

  private async requireExercise(id: string): Promise<Exercise> {
    const exercise = await this.exercises.findById(id)
    if (!exercise) throw new NotFoundError('Exercice introuvable.')
    return exercise
  }

  private async assertCanManageLesson(actorId: string, role: UserRole, lessonId: string): Promise<void> {
    const course = await this.resolveCourse(lessonId)
    if (!course) throw new NotFoundError('Leçon introuvable.')
    this.checkOwnership(course, actorId, role)
  }

  private async resolveCourse(lessonId: string): Promise<Course | null> {
    const lesson = await this.courses.findLessonById(lessonId)
    if (!lesson) return null
    return this.courses.findCourseByModuleId(lesson.moduleId)
  }

  private checkOwnership(course: Course, actorId: string, role: UserRole): void {
    if (role === 'admin') return
    if (role !== 'teacher' || course.creatorId !== actorId) {
      throw new ForbiddenError('Vous ne pouvez modifier que vos propres cours.', undefined)
    }
  }

  private async recordAudit(userId: string, eventType: string, metadata: Record<string, unknown>): Promise<void> {
    try {
      await this.audit.create({ userId, eventType, metadata })
    } catch {
      // Une erreur d'audit ne bloque pas l'opération principale.
    }
  }
}
