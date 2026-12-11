
import {
  Op,
  Sequelize,
  type Includeable,
  type WhereOptions,
} from 'sequelize'
import {
  Course,
  type CourseStatus,
  type CourseLevel,
  type CourseTrack,
  type CourseDomain,
} from './course.model.js'
import { CourseModule } from './course-module.model.js'
import { Lesson } from './lesson.model.js'
import { Exercise } from '../exercises/exercise.model.js'
import { Quiz } from '../quizzes/quiz.model.js'
import { User } from '../users/user.model.js'
import {
  LearningPath,
  type LearningPathSlug,
} from '../learning-paths/learning-path.model.js'
import { LearningPathCourse } from '../learning-paths/learning-path-course.model.js'

export interface CreateCourseRecord {
  title: string
  description?: string | null
  status?: CourseStatus
  level?: CourseLevel
  creatorId?: string | null
  imageUrl?: string | null
  technologies?: string[] | null
  skills?: string[] | null
  objectives?: string[] | null
  prerequisites?: string[] | null
}

export interface ListCoursesInput {
  page: number
  perPage: number
  search?: string
  status?: CourseStatus
  level?: CourseLevel
  track?: CourseTrack
  technology?: string
  domain?: CourseDomain
  creatorId?: string
}

export interface UpdateModuleRecord {
  title?: string
  description?: string | null
  position?: number
}

export interface UpdateLessonRecord {
  title?: string
  content?: string | null
  position?: number
}

export interface ICourseRepository {
  findById(id: string): Promise<Course | null>
  findCourseByModuleId(moduleId: string): Promise<Course | null>
  create(data: CreateCourseRecord): Promise<Course>
  update(
    id: string,
    data: Partial<CreateCourseRecord>,
  ): Promise<Course | null>
  publish(id: string): Promise<Course | null>
  archive(id: string): Promise<Course | null>
  delete(id: string): Promise<boolean>
  list(input: ListCoursesInput): Promise<{ rows: Course[]; count: number }>
  listManaged(
    input: ListCoursesInput,
  ): Promise<{ rows: Course[]; count: number }>
  syncLearningPaths(
    courseId: string,
    slugs: LearningPathSlug[],
  ): Promise<void>
  createModule(
    courseId: string,
    title: string,
    description?: string | null,
    position?: number,
  ): Promise<CourseModule>
  findModuleById(moduleId: string): Promise<CourseModule | null>
  updateModule(
    moduleId: string,
    data: UpdateModuleRecord,
  ): Promise<CourseModule | null>
  deleteModule(moduleId: string): Promise<boolean>
  createLesson(
    moduleId: string,
    title: string,
    content?: string | null,
    position?: number,
  ): Promise<Lesson>
  findLessonById(lessonId: string): Promise<Lesson | null>
  updateLesson(
    lessonId: string,
    data: UpdateLessonRecord,
  ): Promise<Lesson | null>
  deleteLesson(lessonId: string): Promise<boolean>
}

export class CourseRepository implements ICourseRepository {
  async findById(id: string): Promise<Course | null> {
    return Course.findByPk(id, {
      include: [
        {
          model: CourseModule,
          as: 'modules',
          include: [
            {
              model: Lesson,
              as: 'lessons',
              include: [
                { model: Exercise, as: 'exercises' },
                { model: Quiz, as: 'quizzes' },
              ],
            },
          ],
        },
        {
          model: LearningPath,
          as: 'learningPaths',
          attributes: ['id', 'slug', 'title'],
          through: { attributes: [] },
          required: false,
        },
      ],
      order: [
        [{ model: CourseModule, as: 'modules' }, 'position', 'ASC'],
        [
          { model: CourseModule, as: 'modules' },
          { model: Lesson, as: 'lessons' },
          'position',
          'ASC',
        ],
        [
          { model: CourseModule, as: 'modules' },
          { model: Lesson, as: 'lessons' },
          { model: Exercise, as: 'exercises' },
          'position',
          'ASC',
        ],
        [
          { model: CourseModule, as: 'modules' },
          { model: Lesson, as: 'lessons' },
          { model: Quiz, as: 'quizzes' },
          'position',
          'ASC',
        ],
      ],
    })
  }

  async findCourseByModuleId(moduleId: string): Promise<Course | null> {
    const module = await CourseModule.findByPk(moduleId)

    if (!module) {
      return null
    }

    return Course.findByPk(module.courseId)
  }

  async create(data: CreateCourseRecord): Promise<Course> {
    return Course.create({
      title: data.title,
      description: data.description ?? null,
      status: data.status ?? 'draft',
      level: data.level ?? 'beginner',
      creatorId: data.creatorId ?? null,
      imageUrl: data.imageUrl ?? null,
      technologies: data.technologies ?? null,
      skills: data.skills ?? null,
      objectives: data.objectives ?? null,
      prerequisites: data.prerequisites ?? null,
    })
  }

  async update(
    id: string,
    data: Partial<CreateCourseRecord>,
  ): Promise<Course | null> {
    const course = await this.findById(id)

    if (!course) {
      return null
    }

    await Course.update(data, { where: { id } })

    return this.findById(id)
  }

  async publish(id: string): Promise<Course | null> {
    const course = await this.findById(id)

    if (!course) {
      return null
    }

    await Course.update(
      { status: 'published', publishedAt: new Date() },
      { where: { id } },
    )

    return this.findById(id)
  }

  async archive(id: string): Promise<Course | null> {
    const course = await this.findById(id)

    if (!course) {
      return null
    }

    await Course.update({ status: 'archived' }, { where: { id } })

    return this.findById(id)
  }

  async delete(id: string): Promise<boolean> {
    const course = await this.findById(id)

    if (!course) {
      return false
    }

    await course.destroy()

    return true
  }

  async syncLearningPaths(
    courseId: string,
    slugs: LearningPathSlug[],
  ): Promise<void> {
    const uniqueSlugs = [...new Set(slugs)]

    const paths =
      uniqueSlugs.length > 0
        ? await LearningPath.findAll({
            where: { slug: { [Op.in]: uniqueSlugs } },
          })
        : []

    const targetIds = paths.map((path) => path.id)

    await LearningPathCourse.destroy({
      where: {
        courseId,
        ...(targetIds.length > 0
          ? { learningPathId: { [Op.notIn]: targetIds } }
          : {}),
      },
    })

    for (const path of paths) {
      const existing = await LearningPathCourse.findOne({
        where: { courseId, learningPathId: path.id },
      })

      if (existing) {
        continue
      }

      const lastEntry = await LearningPathCourse.findOne({
        where: { learningPathId: path.id },
        order: [['position', 'DESC']],
      })

      await LearningPathCourse.create({
        courseId,
        learningPathId: path.id,
        position: (lastEntry?.position ?? 0) + 1,
        isRequired: true,
      })
    }
  }

  async list(
    input: ListCoursesInput,
  ): Promise<{ rows: Course[]; count: number }> {
    const where = this.buildWhere(input)
    const include = this.buildInclude(input)

    return Course.findAndCountAll({
      where,
      ...(include.length > 0 ? { include } : {}),
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
    })
  }

  async listManaged(
    input: ListCoursesInput,
  ): Promise<{ rows: Course[]; count: number }> {
    const where = this.buildWhere(input)
    const include: Includeable[] = [
      ...this.buildInclude(input),
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'name', 'role'],
        required: false,
      },
    ]

    return Course.findAndCountAll({
      where,
      include,
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [['createdAt', 'DESC']],
    })
  }

  private buildWhere(input: ListCoursesInput): WhereOptions {
    const conditions: WhereOptions[] = []

    if (input.status) conditions.push({ status: input.status })
    if (input.level) conditions.push({ level: input.level })
    if (input.creatorId) conditions.push({ creatorId: input.creatorId })

    if (input.technology) {
      conditions.push(
        Sequelize.where(
          Sequelize.fn(
            'JSON_CONTAINS',
            Sequelize.col('technologies'),
            JSON.stringify(input.technology),
          ),
          1,
        ),
      )
    }

    if (input.domain) {
      conditions.push(this.buildDomainCondition(input.domain))
    }

    if (input.search) {
      conditions.push({
        [Op.or]: [
          { title: { [Op.like]: `%${input.search}%` } },
          { description: { [Op.like]: `%${input.search}%` } },
        ],
      })
    }

    return conditions.length > 0 ? { [Op.and]: conditions } : {}
  }

  private buildDomainCondition(domain: CourseDomain): WhereOptions {
    const containsTechnology = (technology: string) =>
      Sequelize.where(
        Sequelize.fn(
          'JSON_CONTAINS',
          Sequelize.col('technologies'),
          JSON.stringify(technology),
        ),
        1,
      )

    if (domain === 'data') return containsTechnology('Data & IA')
    if (domain === 'design') return containsTechnology('Design UI/UX')
    if (domain === 'productivite') return containsTechnology('Productivité')

    const excludesTechnology = (technology: string) =>
      Sequelize.where(
        Sequelize.fn(
          'COALESCE',
          Sequelize.fn(
            'JSON_CONTAINS',
            Sequelize.col('technologies'),
            JSON.stringify(technology),
          ),
          0,
        ),
        0,
      )

    return {
      [Op.and]: [
        excludesTechnology('Data & IA'),
        excludesTechnology('Design UI/UX'),
        excludesTechnology('Productivité'),
      ],
    }
  }

  private buildInclude(input: ListCoursesInput): Includeable[] {
    if (!input.track) {
      return []
    }

    return [
      {
        model: LearningPath,
        as: 'learningPaths',
        attributes: ['id', 'slug', 'title'],
        through: { attributes: [] },
        where: { slug: input.track },
        required: true,
      },
    ]
  }

  async createModule(
    courseId: string,
    title: string,
    description: string | null = null,
    position: number = 0,
  ): Promise<CourseModule> {
    return CourseModule.create({ courseId, title, description, position })
  }

  async findModuleById(moduleId: string): Promise<CourseModule | null> {
    return CourseModule.findByPk(moduleId)
  }

  async updateModule(
    moduleId: string,
    data: UpdateModuleRecord,
  ): Promise<CourseModule | null> {
    const module = await CourseModule.findByPk(moduleId)

    if (!module) {
      return null
    }

    await module.update(data)

    return module
  }

  async deleteModule(moduleId: string): Promise<boolean> {
    const module = await CourseModule.findByPk(moduleId)

    if (!module) {
      return false
    }

    const lessons = await Lesson.count({
      where: { moduleId },
      paranoid: false,
    })

    if (lessons > 0) {
      return false
    }

    await module.destroy()

    return true
  }

  async createLesson(
    moduleId: string,
    title: string,
    content: string | null = null,
    position: number = 0,
  ): Promise<Lesson> {
    return Lesson.create({
      moduleId,
      title,
      content,
      position,
    })
  }

  async findLessonById(lessonId: string): Promise<Lesson | null> {
    return Lesson.findByPk(lessonId)
  }

  async updateLesson(
    lessonId: string,
    data: UpdateLessonRecord,
  ): Promise<Lesson | null> {
    const lesson = await Lesson.findByPk(lessonId)

    if (!lesson) {
      return null
    }

    await lesson.update(data)

    return lesson
  }

  async deleteLesson(lessonId: string): Promise<boolean> {
    const lesson = await Lesson.findByPk(lessonId)

    if (!lesson) {
      return false
    }

    await lesson.destroy()

    return true
  }
}
