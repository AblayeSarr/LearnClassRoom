
import {
  CourseRepository,
  type ICourseRepository,
} from '../courses/course.repository.js'
import {
  UserRepository,
  type IUserRepository,
} from '../users/user.repository.js'
import type { UserRole } from '../users/user.model.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'
import {
  EnrollmentRepository,
  type IEnrollmentRepository,
} from './enrollment.repository.js'

export class EnrollmentService {
  constructor(
    private readonly enrollments: IEnrollmentRepository =
      new EnrollmentRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly users: IUserRepository = new UserRepository(),
  ) {}

  async enroll(courseId: string, learnerId: string) {
    const course = await this.findPublishedCourse(courseId)
    return this.createEnrollment(course.id, learnerId)
  }

  async enrollByStaff(
    actorId: string,
    actorRole: UserRole,
    courseId: string,
    learnerId: string,
  ) {
    const course = await this.findPublishedCourse(courseId)

    if (actorRole === 'teacher' && course.creatorId !== actorId) {
      throw new ForbiddenError(
        'Vous ne pouvez inscrire des apprenants que dans vos propres cours.',
      )
    }

    const learner = await this.users.findById(learnerId)

    if (!learner) {
      throw new NotFoundError('Apprenant introuvable.')
    }

    if (learner.role !== 'learner') {
      throw new BadRequestError(
        'L’utilisateur ciblé n’est pas un apprenant.',
      )
    }

    return this.createEnrollment(course.id, learnerId)
  }

  async getCourseEnrollments(
    actorId: string,
    actorRole: UserRole,
    courseId: string,
    page: number,
    perPage: number,
    search?: string,
    progress?: 'completed' | 'in_progress',
  ) {
    const course = await this.courses.findById(courseId)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    if (actorRole === 'teacher' && course.creatorId !== actorId) {
      throw new ForbiddenError(
        'Vous ne pouvez consulter que les inscriptions de vos propres cours.',
      )
    }

    const result = await this.enrollments.findByCourse(
      course.id,
      page,
      perPage,
      search,
      progress,
    )

    return {
      enrollments: result.rows.map((enrollment) => enrollment.toJSON()),
      pagination: {
        page,
        per_page: perPage,
        total: result.count,
        total_pages: Math.ceil(result.count / perPage),
      },
    }
  }

  async getMyEnrollments(learnerId: string) {
    const enrollments = await this.enrollments.findByLearner(learnerId)

    return enrollments.map((enrollment) => enrollment.toJSON())
  }

  async updateLessonProgress(
    learnerId: string,
    enrollmentId: string,
    lessonId: string,
  ) {
    const enrollment = await this.enrollments.findByIdAndLearner(
      enrollmentId,
      learnerId,
    )

    if (!enrollment) {
      throw new NotFoundError('Inscription introuvable.')
    }

    const lesson = await this.enrollments.findLessonInCourse(
      lessonId,
      enrollment.courseId,
    )

    if (!lesson) {
      throw new NotFoundError(
        'Leçon introuvable dans le cours concerné.',
      )
    }

    const progress = await this.enrollments.updateLessonProgress(
      enrollmentId,
      lessonId,
    )

    return {
      enrollment_id: progress.enrollmentId,
      lesson_id: progress.lessonId,
      completed: progress.completed,
      completed_at: progress.completedAt,
    }
  }

  private async findPublishedCourse(courseId: string) {
    const course = await this.courses.findById(courseId)

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    if (course.status !== 'published') {
      throw new ForbiddenError(
        'Seuls les cours publiés sont accessibles à l’inscription.',
      )
    }

    return course
  }

  private async createEnrollment(
    courseId: string,
    learnerId: string,
  ) {
    const existingEnrollment =
      await this.enrollments.findByCourseAndLearner(
        courseId,
        learnerId,
      )

    if (existingEnrollment) {
      throw new ConflictError(
        'Cet apprenant est déjà inscrit à ce cours.',
      )
    }

    const enrollment = await this.enrollments.create(
      courseId,
      learnerId,
    )

    return {
      id: enrollment.id,
      course_id: enrollment.courseId,
      learner_id: enrollment.learnerId,
      created_at: enrollment.createdAt,
    }
  }
}
