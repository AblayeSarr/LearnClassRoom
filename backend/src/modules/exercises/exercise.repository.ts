import { Exercise } from './exercise.model.js'
import { ExerciseSubmission } from './exercise-submission.model.js'
import type { ExerciseLanguage, ExerciseTest } from './exercise.model.js'

export interface CreateExerciseRecord {
  lessonId: string
  title: string
  instructions?: string | null
  language?: ExerciseLanguage
  starterCode?: string | null
  previewHtml?: string | null
  tests?: ExerciseTest[]
  position?: number
}

export interface UpdateExerciseRecord {
  title?: string
  instructions?: string | null
  language?: ExerciseLanguage
  starterCode?: string | null
  previewHtml?: string | null
  tests?: ExerciseTest[]
  position?: number
}

export interface CreateSubmissionRecord {
  exerciseId: string
  userId: string
  code: string
  passed: boolean
  results: unknown
}

export interface IExerciseRepository {
  findById(id: string): Promise<Exercise | null>
  create(data: CreateExerciseRecord): Promise<Exercise>
  update(id: string, data: UpdateExerciseRecord): Promise<Exercise | null>
  delete(id: string): Promise<boolean>
  createSubmission(data: CreateSubmissionRecord): Promise<ExerciseSubmission>
  listSubmissions(exerciseId: string): Promise<ExerciseSubmission[]>
  listUserSubmissions(exerciseId: string, userId: string): Promise<ExerciseSubmission[]>
}

export class ExerciseRepository implements IExerciseRepository {
  async findById(id: string): Promise<Exercise | null> {
    return Exercise.findByPk(id)
  }

  async create(data: CreateExerciseRecord): Promise<Exercise> {
    return Exercise.create({
      lessonId: data.lessonId,
      title: data.title,
      instructions: data.instructions ?? null,
      language: data.language ?? 'javascript',
      starterCode: data.starterCode ?? null,
      previewHtml: data.previewHtml ?? null,
      tests: data.tests ?? [],
      position: data.position ?? 0,
    })
  }

  async update(id: string, data: UpdateExerciseRecord): Promise<Exercise | null> {
    const exercise = await Exercise.findByPk(id)
    if (!exercise) return null

    await exercise.update({
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.instructions !== undefined ? { instructions: data.instructions } : {}),
      ...(data.language !== undefined ? { language: data.language } : {}),
      ...(data.starterCode !== undefined ? { starterCode: data.starterCode } : {}),
      ...(data.previewHtml !== undefined ? { previewHtml: data.previewHtml } : {}),
      ...(data.tests !== undefined ? { tests: data.tests } : {}),
      ...(data.position !== undefined ? { position: data.position } : {}),
    })

    return exercise
  }

  async delete(id: string): Promise<boolean> {
    const count = await Exercise.destroy({ where: { id } })
    return count > 0
  }

  async createSubmission(data: CreateSubmissionRecord): Promise<ExerciseSubmission> {
    return ExerciseSubmission.create({
      exerciseId: data.exerciseId,
      userId: data.userId,
      code: data.code,
      passed: data.passed,
      results: data.results,
    })
  }

  async listSubmissions(exerciseId: string): Promise<ExerciseSubmission[]> {
    return ExerciseSubmission.findAll({
      where: { exerciseId },
      order: [['created_at', 'DESC']],
    })
  }

  async listUserSubmissions(exerciseId: string, userId: string): Promise<ExerciseSubmission[]> {
    return ExerciseSubmission.findAll({
      where: { exerciseId, userId },
      order: [['created_at', 'DESC']],
    })
  }
}
