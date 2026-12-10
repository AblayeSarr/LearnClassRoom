
import {
  AuthAuditRepository,
  type IAuthAuditRepository,
} from '../auth/auth-audit.repository.js'

import {
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from '../../shared/errors.js'

import {
  EnrollmentRepository,
  type IEnrollmentRepository,
} from '../enrollments/enrollment.repository.js'

import type { UserRole } from '../users/user.model.js'
import type { Course } from './course.model.js'
import type { CourseModule } from './course-module.model.js'
import type { Lesson } from './lesson.model.js'

import {
  CourseRepository,
  type ICourseRepository,
  type CreateCourseRecord,
  type ListCoursesInput,
  type UpdateModuleRecord,
  type UpdateLessonRecord,
} from './course.repository.js'

import {
  classifyCourseDomains,
  resolveLearningPaths,
} from './course-track.js'

import { logger } from '../../config/logger.js'

type CourseModuleWithLessons = CourseModule & {
  lessons?: Lesson[]
}

export class CourseService {
  constructor(
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly audit: IAuthAuditRepository = new AuthAuditRepository(),
    private readonly enrollments: IEnrollmentRepository =
      new EnrollmentRepository(),
  ) {}

  async create(actorId: string, input: CreateCourseRecord) {
    const course = await this.courses.create({
      ...input,
      creatorId: actorId,
    })

    await this.syncCourseLearningPaths(course)

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.created',
      metadata: {
        course_id: course.id,
        title: course.title,
        status: course.status,
      },
    })

    return course.toSafeJSON()
  }

  // Ancienne méthode conservée pour les usages internes existants.
  async list(input: ListCoursesInput) {
    const result = await this.courses.list(input)

    return {
      courses: result.rows.map((course) => course.toSafeJSON()),
      pagination: {
        page: input.page,
        per_page: input.perPage,
        total: result.count,
        total_pages: Math.ceil(result.count / input.perPage),
      },
    }
  }

  // Catalogue public : seuls les cours publiés sont visibles.
  async listPublic(input: ListCoursesInput) {
    const result = await this.courses.list({
      ...input,
      status: 'published',
    })

    return {
      courses: result.rows.map((course) => course.toSafeJSON()),
      pagination: {
        page: input.page,
        per_page: input.perPage,
        total: result.count,
        total_pages: Math.ceil(result.count / input.perPage),
      },
    }
  }

  // Ancienne méthode conservée pour les usages internes existants.
  async show(id: string) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    return this.serializeCourseWithModules(course, true)
  }

  // Détail public : un cours non publié est considéré comme introuvable.
  async showPublic(id: string) {
    const course = await this.courses.findById(id)

    if (!course || course.status !== 'published') {
      throw new NotFoundError('Cours introuvable.')
    }

    return this.serializeCourseWithModules(course)
  }

  // Liste des cours dans l'espace de gestion.
  async listManaged(
    actorId: string,
    role: UserRole,
    input: ListCoursesInput,
  ) {
    if (role !== 'admin' && role !== 'teacher') {
      throw new ForbiddenError(
        'Vous ne pouvez pas accéder à la gestion des cours.',
        undefined,
      )
    }

    const filters: ListCoursesInput = {
      ...input,
    }

    // Un enseignant ne voit que ses propres cours.
    if (role === 'teacher') {
      filters.creatorId = actorId
    }

  // Un administrateur conserve l'accès à tous les cours.
  const result = await this.courses.listManaged(filters)

    return {
      courses: result.rows.map((course) => course.toSafeJSON()),
      pagination: {
        page: input.page,
        per_page: input.perPage,
        total: result.count,
        total_pages: Math.ceil(result.count / input.perPage),
      },
    }
  }

  // Détail d'un cours dans l'espace de gestion.
  async showManaged(
    actorId: string,
    role: UserRole,
    id: string,
  ) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    return this.serializeCourseWithModules(course, true)
  }

  async update(
    actorId: string,
    role: UserRole,
    id: string,
    input: Partial<CreateCourseRecord>,
  ) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const updated = await this.courses.update(id, input)

    if (!updated) {
      throw new NotFoundError('Cours introuvable.')
    }

    await this.syncCourseLearningPaths(updated)

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.updated',
      metadata: {
        course_id: updated.id,
        changes: input,
      },
    })

    return updated.toSafeJSON()
  }

  async publish(actorId: string, role: UserRole, id: string) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    if (course.status === 'archived') {
      throw new ConflictError(
        'Un cours archivé ne peut pas être publié.',
        undefined,
        'ARCHIVED_COURSE',
      )
    }

    if (course.status === 'published') {
      throw new ConflictError(
        'Ce cours est déjà publié.',
        undefined,
        'ALREADY_PUBLISHED',
      )
    }

    const updated = await this.courses.publish(id)

    if (!updated) {
      throw new NotFoundError('Cours introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.published',
      metadata: {
        course_id: updated.id,
      },
    })

    return updated.toSafeJSON()
  }

  async archive(actorId: string, role: UserRole, id: string) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    if (course.status === 'archived') {
      throw new ConflictError(
        'Ce cours est déjà archivé.',
        undefined,
        'ALREADY_ARCHIVED',
      )
    }

    const updated = await this.courses.archive(id)

    if (!updated) {
      throw new NotFoundError('Cours introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.archived',
      metadata: {
        course_id: updated.id,
      },
    })

    return updated.toSafeJSON()
  }

  async remove(actorId: string, role: UserRole, id: string) {
    const course = await this.courses.findById(id)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    if (course.status !== 'draft') {
      throw new ForbiddenError(
        'Seuls les brouillons peuvent être supprimés.',
        undefined,
      )
    }

    const enrollmentCount = await this.enrollments.countByCourse(id)

    if (enrollmentCount > 0) {
      throw new ConflictError(
        'Impossible de supprimer un cours qui possède des apprenants inscrits.',
      )
    }

    const deleted = await this.courses.delete(id)

    if (!deleted) {
      throw new NotFoundError('Cours introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.deleted',
      metadata: {
        course_id: id,
      },
    })

    return { message: 'Cours supprimé.' }
  }

  async addModule(
    actorId: string,
    role: UserRole,
    courseId: string,
    title: string,
    description?: string | null,
    position?: number,
  ) {
    const course = await this.courses.findById(courseId)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const module = await this.courses.createModule(
      courseId,
      title,
      description ?? null,
      position ?? 0,
    )

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.module.added',
      metadata: {
        course_id: courseId,
        module_id: module.id,
        title,
        description: description ?? null,
      },
    })

    return module.toSafeJSON()
  }

  async updateModule(
    actorId: string,
    role: UserRole,
    moduleId: string,
    input: UpdateModuleRecord,
  ) {
    const module = await this.courses.findModuleById(moduleId)

    if (!module) {
      throw new NotFoundError('Module introuvable.')
    }

    const course = await this.courses.findCourseByModuleId(moduleId)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const updated = await this.courses.updateModule(moduleId, input)

    if (!updated) {
      throw new NotFoundError('Module introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.module.updated',
      metadata: {
        course_id: course.id,
        module_id: moduleId,
        changes: input,
      },
    })

    return updated.toSafeJSON()
  }

  async deleteModule(
    actorId: string,
    role: UserRole,
    moduleId: string,
  ) {
    const module = await this.courses.findModuleById(moduleId)

    if (!module) {
      throw new NotFoundError('Module introuvable.')
    }

    const course = await this.courses.findCourseByModuleId(moduleId)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const deleted = await this.courses.deleteModule(moduleId)

    if (!deleted) {
      throw new ConflictError(
        'Ce module contient encore des leçons et ne peut pas être supprimé.',
        undefined,
        'MODULE_NOT_EMPTY',
      )
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.module.deleted',
      metadata: {
        course_id: course.id,
        module_id: moduleId,
      },
    })

    return { message: 'Module supprimé.' }
  }

  async addLesson(
    actorId: string,
    role: UserRole,
    moduleId: string,
    title: string,
    content?: string | null,
    position?: number,
  ) {
    const course = await this.courses.findCourseByModuleId(moduleId)

    if (!course) {
      throw new NotFoundError('Module ou cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const lesson = await this.courses.createLesson(
      moduleId,
      title,
      content ?? null,
      position,
    )

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.lesson.added',
      metadata: {
        course_id: course.id,
        module_id: moduleId,
        lesson_id: lesson.id,
        title,
      },
    })

    return lesson.toSafeJSON()
  }

  async updateLesson(
    actorId: string,
    role: UserRole,
    lessonId: string,
    input: UpdateLessonRecord,
  ) {
    const lesson = await this.courses.findLessonById(lessonId)

    if (!lesson) {
      throw new NotFoundError('Leçon introuvable.')
    }

    const course = await this.courses.findCourseByModuleId(
      lesson.moduleId,
    )

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const updated = await this.courses.updateLesson(lessonId, input)

    if (!updated) {
      throw new NotFoundError('Leçon introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.lesson.updated',
      metadata: {
        course_id: course.id,
        module_id: lesson.moduleId,
        lesson_id: lessonId,
        changes: input,
      },
    })

    return updated.toSafeJSON()
  }

  async deleteLesson(
    actorId: string,
    role: UserRole,
    lessonId: string,
  ) {
    const lesson = await this.courses.findLessonById(lessonId)

    if (!lesson) {
      throw new NotFoundError('Leçon introuvable.')
    }

    const course = await this.courses.findCourseByModuleId(
      lesson.moduleId,
    )

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    this.checkOwnership(course, actorId, role)

    const deleted = await this.courses.deleteLesson(lessonId)

    if (!deleted) {
      throw new NotFoundError('Leçon introuvable.')
    }

    await this.recordAudit({
      userId: actorId,
      eventType: 'course.lesson.deleted',
      metadata: {
        course_id: course.id,
        module_id: lesson.moduleId,
        lesson_id: lessonId,
      },
    })

    return { message: 'Leçon supprimée.' }
  }

  private async syncCourseLearningPaths(course: Course): Promise<void> {
    try {
      const domains = classifyCourseDomains(course)
      await this.courses.syncLearningPaths(
        course.id,
        resolveLearningPaths(domains),
      )
    } catch (error) {
      logger.warn(
        { error, courseId: course.id },
        'Impossible de rattacher automatiquement le cours à un parcours.',
      )
    }
  }

  private checkOwnership(
    course: Course,
    actorId: string,
    role: UserRole,
  ): void {
    if (role === 'admin') {
      return
    }

    if (role !== 'teacher' || course.creatorId !== actorId) {
      throw new ForbiddenError(
        'Vous ne pouvez modifier que vos propres cours.',
        undefined,
      )
    }
  }

  private serializeCourseWithModules(
    course: Course & { modules?: CourseModuleWithLessons[] },
    includeUnpublishedQuizzes = false,
  ) {
    const modules = course.modules ?? []

    return {
      ...course.toSafeJSON(),
      modules: modules.map((module) => ({
        ...module.toSafeJSON(),
        lessons: (module.lessons ?? []).map((lesson) => ({
          ...lesson.toSafeJSON(),
          exercises: (lesson.exercises ?? []).map((exercise) =>
            exercise.toSafeJSON(),
          ),
          quizzes: (lesson.quizzes ?? [])
            .filter((quiz) => includeUnpublishedQuizzes || quiz.isPublished)
            .map((quiz) => quiz.toSafeJSON()),
        })),
      })),
    }
  }

  private async recordAudit(
    data: Parameters<IAuthAuditRepository['create']>[0],
  ) {
    try {
      await this.audit.create(data)
    } catch {
      // Une erreur d'audit ne bloque pas l'opération principale.
    }
  }
}
