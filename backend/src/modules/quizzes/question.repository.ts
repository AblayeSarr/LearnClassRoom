import { Op } from 'sequelize'

import {
  Question,
  type QuestionLevel,
  type QuestionType,
} from './question.model.js'

export interface CreateQuestionRecord {
  technology: string
  skill: string
  level?: QuestionLevel
  type?: QuestionType
  prompt: string
  options: string[]
  correctOptions: number[]
  explanation?: string | null
  isActive?: boolean
  createdBy?: string | null
}

export interface UpdateQuestionRecord {
  technology?: string
  skill?: string
  level?: QuestionLevel
  type?: QuestionType
  prompt?: string
  options?: string[]
  correctOptions?: number[]
  explanation?: string | null
  isActive?: boolean
}

export interface ListQuestionsInput {
  technology?: string
  skill?: string
  level?: QuestionLevel
  activeOnly?: boolean
}

export interface IQuestionRepository {
  findAll(input: ListQuestionsInput): Promise<Question[]>
  findById(id: string): Promise<Question | null>
  findByIds(ids: string[]): Promise<Question[]>
  create(data: CreateQuestionRecord): Promise<Question>
  update(id: string, data: UpdateQuestionRecord): Promise<Question | null>
  delete(id: string): Promise<boolean>
  countByTechnology(technology: string): Promise<number>
}

export class QuestionRepository implements IQuestionRepository {
  async findAll(input: ListQuestionsInput): Promise<Question[]> {
    const where: Record<string, unknown> = {}

    if (input.technology) {
      where.technology = input.technology
    }

    if (input.skill) {
      where.skill = input.skill
    }

    if (input.level) {
      where.level = input.level
    }

    if (input.activeOnly) {
      where.isActive = true
    }

    return Question.findAll({
      where,
      order: [
        ['technology', 'ASC'],
        ['skill', 'ASC'],
        ['created_at', 'DESC'],
      ],
    })
  }

  async findById(id: string): Promise<Question | null> {
    return Question.findByPk(id)
  }

  async findByIds(ids: string[]): Promise<Question[]> {
    if (ids.length === 0) return []

    return Question.findAll({
      where: { id: { [Op.in]: ids } },
    })
  }

  async create(data: CreateQuestionRecord): Promise<Question> {
    return Question.create({
      technology: data.technology,
      skill: data.skill,
      level: data.level ?? 'beginner',
      type: data.type ?? 'single',
      prompt: data.prompt,
      options: data.options,
      correctOptions: data.correctOptions,
      explanation: data.explanation ?? null,
      isActive: data.isActive ?? true,
      createdBy: data.createdBy ?? null,
    })
  }

  async update(
    id: string,
    data: UpdateQuestionRecord,
  ): Promise<Question | null> {
    const question = await Question.findByPk(id)
    if (!question) return null

    await question.update({
      ...(data.technology !== undefined
        ? { technology: data.technology }
        : {}),
      ...(data.skill !== undefined ? { skill: data.skill } : {}),
      ...(data.level !== undefined ? { level: data.level } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.prompt !== undefined ? { prompt: data.prompt } : {}),
      ...(data.options !== undefined ? { options: data.options } : {}),
      ...(data.correctOptions !== undefined
        ? { correctOptions: data.correctOptions }
        : {}),
      ...(data.explanation !== undefined
        ? { explanation: data.explanation }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    })

    return question
  }

  async delete(id: string): Promise<boolean> {
    const count = await Question.destroy({ where: { id } })
    return count > 0
  }

  async countByTechnology(technology: string): Promise<number> {
    return Question.count({ where: { technology, isActive: true } })
  }
}
