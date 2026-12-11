import { NotFoundError } from '../../shared/errors.js'
import { LearningPath } from './learning-path.model.js'
import {
  LearningPathRepository,
  type ILearningPathRepository,
  type LearningPathCourseRow,
} from './learning-path.repository.js'

export class LearningPathService {
  constructor(
    private readonly paths: ILearningPathRepository =
      new LearningPathRepository(),
  ) {}

  async list() {
    const paths = await this.paths.findAll()
    const entries = await this.paths.findCoursesByPathIds(
      paths.map((path) => path.id),
    )

    const entriesByPath = new Map<string, LearningPathCourseRow[]>()

    for (const entry of entries) {
      const current = entriesByPath.get(entry.learningPathId)

      if (current) {
        current.push(entry)
      } else {
        entriesByPath.set(entry.learningPathId, [entry])
      }
    }

    return {
      paths: paths.map((path) =>
        this.serialize(path, entriesByPath.get(path.id) ?? []),
      ),
    }
  }

  async show(slug: string) {
    const path = await this.paths.findBySlug(slug)

    if (!path) {
      throw new NotFoundError('Parcours introuvable.')
    }

    return this.serialize(path, await this.paths.findCourses(path.id))
  }

  private serialize(
    path: LearningPath,
    courseEntries: LearningPathCourseRow[],
  ) {
    return {
      ...path.toSafeJSON(),
      courses: courseEntries
        .filter(
          (entry) => entry.course?.status === 'published',
        )
        .map((entry) => ({
          ...entry.course!.toSafeJSON(),
          position: entry.position,
          is_required: entry.isRequired,
        })),
    }
  }
}
