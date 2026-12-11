import { Op } from 'sequelize'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { LearningPathCourse } from './learning-path-course.model.js'
import { LearningPath } from './learning-path.model.js'

export interface LearningPathCourseRow {
  course?: Course
  position: number
  isRequired: boolean
}

export interface LearningPathCourseEntry extends LearningPathCourseRow {
  course: Course
}

export interface ILearningPathRepository {
  findAll(): Promise<LearningPath[]>
  findBySlug(slug: string): Promise<LearningPath | null>
  findCourses(learningPathId: string): Promise<LearningPathCourseEntry[]>
  findCoursesByPathIds(
    learningPathIds: string[],
  ): Promise<LearningPathCourse[]>
}

export class LearningPathRepository implements ILearningPathRepository {
  async findAll(): Promise<LearningPath[]> {
    return LearningPath.findAll({
      order: [
        ['position', 'ASC'],
        ['title', 'ASC'],
      ],
    })
  }

  async findBySlug(slug: string): Promise<LearningPath | null> {
    return LearningPath.findOne({ where: { slug } })
  }

  async findCourses(
    learningPathId: string,
  ): Promise<LearningPathCourseEntry[]> {
    const rows = await LearningPathCourse.findAll({
      where: { learningPathId },
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'name', 'role'],
              required: false,
            },
          ],
        },
      ],
      order: [['position', 'ASC']],
    })

    return rows
      .filter((row) => Boolean(row.course))
      .map((row) => ({
        course: row.course as Course,
        position: row.position,
        isRequired: row.isRequired,
      }))
  }

  async findCoursesByPathIds(
    learningPathIds: string[],
  ): Promise<LearningPathCourse[]> {
    if (learningPathIds.length === 0) {
      return []
    }

    return LearningPathCourse.findAll({
      where: { learningPathId: { [Op.in]: learningPathIds } },
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'name', 'role'],
              required: false,
            },
          ],
        },
      ],
      order: [
        ['learningPathId', 'ASC'],
        ['position', 'ASC'],
      ],
    })
  }
}
