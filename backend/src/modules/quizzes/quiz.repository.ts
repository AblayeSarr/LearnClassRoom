import { Op } from 'sequelize'

import { Question } from './question.model.js'
import { Quiz } from './quiz.model.js'
import { QuizQuestion } from './quiz-question.model.js'
import {
  QuizAttempt,
  type QuizQuestionResult,
  type QuizSkillResult,
} from './quiz-attempt.model.js'

export interface CreateQuizRecord {
  lessonId: string
  title: string
  description?: string | null
  passScore?: number
  randomize?: boolean
  questionCount?: number | null
  isPublished?: boolean
  position?: number
  createdBy?: string | null
  questionIds: string[]
}

export interface UpdateQuizRecord {
  title?: string
  description?: string | null
  passScore?: number
  randomize?: boolean
  questionCount?: number | null
  isPublished?: boolean
  position?: number
  questionIds?: string[]
}

export interface CreateAttemptRecord {
  quizId: string
  userId: string
  questionIds: string[]
  total: number
  startedAt: Date
}

export interface CompleteAttemptRecord {
  answers: Record<string, number[]>
  correctCount: number
  score: number
  passed: boolean
  results: QuizQuestionResult[]
  skillResults: QuizSkillResult[]
  completedAt: Date
}

export interface IQuizRepository {
  findById(id: string): Promise<Quiz | null>
  listByLesson(lessonId: string): Promise<Quiz[]>
  create(data: CreateQuizRecord): Promise<Quiz>
  update(id: string, data: UpdateQuizRecord): Promise<Quiz | null>
  delete(id: string): Promise<boolean>
  createAttempt(data: CreateAttemptRecord): Promise<QuizAttempt>
  findAttempt(id: string): Promise<QuizAttempt | null>
  completeAttempt(
    id: string,
    data: CompleteAttemptRecord,
  ): Promise<QuizAttempt | null>
  listAttemptsByQuizAndUser(
    quizId: string,
    userId: string,
  ): Promise<QuizAttempt[]>
  listAttemptsByUser(userId: string): Promise<QuizAttempt[]>
  listAttemptsByQuiz(quizId: string): Promise<QuizAttempt[]>
}

function quizQuestionsInclude() {
  return [
    {
      model: QuizQuestion,
      as: 'quizQuestions',
      include: [{ model: Question, as: 'question' }],
    },
  ]
}

export class QuizRepository implements IQuizRepository {
  async findById(id: string): Promise<Quiz | null> {
    const quiz = await Quiz.findByPk(id, {
      include: quizQuestionsInclude(),
    })

    if (!quiz) return null

    sortQuizQuestions(quiz)
    return quiz
  }

  async listByLesson(lessonId: string): Promise<Quiz[]> {
    const quizzes = await Quiz.findAll({
      where: { lessonId },
      include: quizQuestionsInclude(),
      order: [
        ['position', 'ASC'],
        ['created_at', 'ASC'],
      ],
    })

    for (const quiz of quizzes) sortQuizQuestions(quiz)
    return quizzes
  }

  async create(data: CreateQuizRecord): Promise<Quiz> {
    const quiz = await Quiz.create({
      lessonId: data.lessonId,
      title: data.title,
      description: data.description ?? null,
      passScore: data.passScore ?? 60,
      randomize: data.randomize ?? true,
      questionCount: data.questionCount ?? null,
      isPublished: data.isPublished ?? true,
      position: data.position ?? 0,
      createdBy: data.createdBy ?? null,
    })

    await this.setQuestions(quiz.id, data.questionIds)
    return (await this.findById(quiz.id)) ?? quiz
  }

  async update(id: string, data: UpdateQuizRecord): Promise<Quiz | null> {
    const quiz = await Quiz.findByPk(id)
    if (!quiz) return null

    await quiz.update({
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.passScore !== undefined ? { passScore: data.passScore } : {}),
      ...(data.randomize !== undefined ? { randomize: data.randomize } : {}),
      ...(data.questionCount !== undefined
        ? { questionCount: data.questionCount }
        : {}),
      ...(data.isPublished !== undefined
        ? { isPublished: data.isPublished }
        : {}),
      ...(data.position !== undefined ? { position: data.position } : {}),
    })

    if (data.questionIds !== undefined) {
      await this.setQuestions(id, data.questionIds)
    }

    return this.findById(id)
  }

  async delete(id: string): Promise<boolean> {
    const count = await Quiz.destroy({ where: { id } })
    return count > 0
  }

  async createAttempt(data: CreateAttemptRecord): Promise<QuizAttempt> {
    return QuizAttempt.create({
      quizId: data.quizId,
      userId: data.userId,
      questionIds: data.questionIds,
      answers: {},
      total: data.total,
      startedAt: data.startedAt,
    })
  }

  async findAttempt(id: string): Promise<QuizAttempt | null> {
    return QuizAttempt.findByPk(id, {
      include: [
        {
          model: Quiz,
          as: 'quiz',
          attributes: ['id', 'title', 'lesson_id', 'pass_score'],
        },
      ],
    })
  }

  async completeAttempt(
    id: string,
    data: CompleteAttemptRecord,
  ): Promise<QuizAttempt | null> {
    const attempt = await QuizAttempt.findByPk(id)
    if (!attempt) return null

    await attempt.update({
      answers: data.answers,
      correctCount: data.correctCount,
      score: data.score,
      passed: data.passed,
      results: data.results,
      skillResults: data.skillResults,
      completedAt: data.completedAt,
    })

    return attempt
  }

  async listAttemptsByQuizAndUser(
    quizId: string,
    userId: string,
  ): Promise<QuizAttempt[]> {
    return QuizAttempt.findAll({
      where: { quizId, userId },
      include: attemptQuizInclude(),
      order: [['created_at', 'DESC']],
    })
  }

  async listAttemptsByUser(userId: string): Promise<QuizAttempt[]> {
    return QuizAttempt.findAll({
      where: { userId, completedAt: { [Op.ne]: null } },
      include: attemptQuizInclude(),
      order: [['created_at', 'DESC']],
    })
  }

  async listAttemptsByQuiz(quizId: string): Promise<QuizAttempt[]> {
    return QuizAttempt.findAll({
      where: { quizId },
      include: attemptQuizInclude(),
      order: [['created_at', 'DESC']],
    })
  }

  private async setQuestions(
    quizId: string,
    questionIds: string[],
  ): Promise<void> {
    await QuizQuestion.destroy({ where: { quizId } })

    if (questionIds.length === 0) return

    await QuizQuestion.bulkCreate(
      questionIds.map((questionId, index) => ({
        quizId,
        questionId,
        position: index,
      })),
    )
  }
}

function attemptQuizInclude() {
  return [
    {
      model: Quiz,
      as: 'quiz',
      attributes: ['id', 'title', 'lesson_id', 'pass_score'],
    },
  ]
}

function sortQuizQuestions(quiz: Quiz & { quizQuestions?: QuizQuestion[] }): void {
  quiz.quizQuestions?.sort((a, b) => a.position - b.position)
}
