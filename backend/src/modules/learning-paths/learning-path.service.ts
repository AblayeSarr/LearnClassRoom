import { NotFoundError } from '../../shared/errors.js'
import { LearningPath } from './learning-path.model.js'
import {
  LearningPathRepository,
  type ILearningPathRepository,
} from './learning-path.repository.js'

export class LearningPathService {
  constructor(
    private readonly paths: ILearningPathRepository =
      new LearningPathRepository(),
  ) {}

  async list() {
    const paths = await this.paths.findAll()

    return {
      paths: await Promise.all(
        paths.map((path) => this.serialize(path)),
      ),
    }
  }

  async show(slug: string) {
    const path = await this.paths.findBySlug(slug)

    if (!path) {
      throw new NotFoundError('Parcours introuvable.')
    }

    return this.serialize(path)
  }

  private async serialize(path: LearningPath) {
    const courseEntries = await this.paths.findCourses(path.id)

    return {
      ...path.toSafeJSON(),
      courses: courseEntries
        .filter((entry) => entry.course.status === 'published')
        .map((entry) => ({
          ...entry.course.toSafeJSON(),
          position: entry.position,
          is_required: entry.isRequired,
        })),
    }
  }
}
