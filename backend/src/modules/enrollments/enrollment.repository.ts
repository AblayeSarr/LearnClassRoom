
import { Enrollment } from './enrollment.model.js'
import { User } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'
import { LessonProgress } from './lesson-progress.model.js'
import { Lesson } from '../courses/lesson.model.js'
import { CourseModule } from '../courses/course-module.model.js'
import { Op } from 'sequelize'

export interface IEnrollmentRepository {
  findByCourseAndLearner(
    courseId: string,
    learnerId: string,
  ): Promise<Enrollment | null>

  findByCourse(
    courseId: string,
    page: number,
    perPage: number,
    search?: string,
    progress?: 'completed' | 'in_progress',
  ): Promise<{ rows: Enrollment[]; count: number }>

  findByLearner(learnerId: string): Promise<Enrollment[]>

  findByIdAndLearner(
    enrollmentId: string,
    learnerId: string,
  ): Promise<Enrollment | null>

  findLessonInCourse(
    lessonId: string,
    courseId: string,
  ): Promise<Lesson | null>

  updateLessonProgress(
    enrollmentId: string,
    lessonId: string,
  ): Promise<LessonProgress>

  countByCourse(courseId: string): Promise<number>

  create(courseId: string, learnerId: string): Promise<Enrollment>
}

export class EnrollmentRepository implements IEnrollmentRepository {
  async findByCourseAndLearner(
    courseId: string,
    learnerId: string,
  ): Promise<Enrollment | null> {
    return Enrollment.findOne({
      where: {
        courseId,
        learnerId,
      },
    })
  }

  async findByCourse(
    courseId: string,
    page: number,
    perPage: number,
    search?: string,
    progress?: 'completed' | 'in_progress',
  ): Promise<{ rows: Enrollment[]; count: number }> {
    const learnerInclude = {
      model: User,
      as: 'learner',
      attributes: ['id', 'name', 'email'],
      where: search
        ? {
            [Op.or]: [
              { name: { [Op.like]: `%${search}%` } },
              { email: { [Op.like]: `%${search}%` } },
            ],
          }
        : undefined,
      required: Boolean(search),
    }

    if (!progress) {
      return Enrollment.findAndCountAll({
        where: { courseId },
        include: [learnerInclude],
        limit: perPage,
        offset: (page - 1) * perPage,
        order: [['createdAt', 'ASC']],
        distinct: true,
      })
    }

    const totalLessons = await Lesson.count({
      include: [
        {
          model: CourseModule,
          as: 'module',
          attributes: [],
          where: { courseId },
          required: true,
        },
      ],
    })

    const enrollments = await Enrollment.findAll({
      where: { courseId },
      include: [
        learnerInclude,
        {
          model: LessonProgress,
          as: 'lessonProgress',
          attributes: ['id', 'completed'],
          required: false,
          include: [
            {
              model: Lesson,
              as: 'lesson',
              attributes: [],
              required: true,
              include: [
                {
                  model: CourseModule,
                  as: 'module',
                  attributes: [],
                  where: { courseId },
                  required: true,
                },
              ],
            },
          ],
        },
      ],
      order: [['createdAt', 'ASC']],
    })

    // Application du filtre de progression.
    const filteredEnrollments = enrollments.filter((enrollment) => {
      const lessonProgress =
        enrollment.get('lessonProgress') as LessonProgress[]

      const completedLessons = lessonProgress.filter(
        (item) => item.completed,
      ).length

      if (progress === 'completed') {
        return (
          totalLessons > 0 &&
          completedLessons === totalLessons
        )
      }

      return completedLessons < totalLessons
    })

    // Pagination après filtrage.
    const offset = (page - 1) * perPage

    return {
      rows: filteredEnrollments.slice(offset, offset + perPage),
      count: filteredEnrollments.length,
    }
  }

  async findByLearner(learnerId: string): Promise<Enrollment[]> {
    return Enrollment.findAll({
      where: { learnerId },
      include: [
        {
          model: Course,
          as: 'course',
          attributes: ['id', 'title', 'status'],
          include: [
            {
              model: CourseModule,
              as: 'modules',
              attributes: ['id', 'courseId', 'title', 'position'],
              include: [
                {
                  model: Lesson,
                  as: 'lessons',
                  attributes: ['id', 'moduleId', 'title', 'position'],
                },
              ],
            },
          ],
        },
        {
          model: LessonProgress,
          as: 'lessonProgress',
          attributes: [
            'id',
            'lessonId',
            'completed',
            'completedAt',
          ],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
    })
  }

  async findByIdAndLearner(
    enrollmentId: string,
    learnerId: string,
  ): Promise<Enrollment | null> {
    return Enrollment.findOne({
      where: {
        id: enrollmentId,
        learnerId,
      },
    })
  }

  async findLessonInCourse(
    lessonId: string,
    courseId: string,
  ): Promise<Lesson | null> {
    return Lesson.findOne({
      where: { id: lessonId },
      include: [
        {
          model: CourseModule,
          as: 'module',
          where: { courseId },
          attributes: [],
        },
      ],
    })
  }

  async updateLessonProgress(
    enrollmentId: string,
    lessonId: string,
  ): Promise<LessonProgress> {
    const [progress] = await LessonProgress.findOrCreate({
      where: {
        enrollmentId,
        lessonId,
      },
      defaults: {
        enrollmentId,
        lessonId,
        completed: true,
        completedAt: new Date(),
      },
    })

    if (!progress.completed) {
      await progress.update({
        completed: true,
        completedAt: new Date(),
      })
    }

    return progress
  }

  async countByCourse(courseId: string): Promise<number> {
    return Enrollment.count({
      where: { courseId },
    })
  }

  async create(
    courseId: string,
    learnerId: string,
  ): Promise<Enrollment> {
    return Enrollment.create({
      courseId,
      learnerId,
    })
  }
}
