import {
  AuthAuditRepository,
  type IAuthAuditRepository,
} from '../auth/auth-audit.repository.js'
import {
  CourseRepository,
  type ICourseRepository,
} from '../courses/course.repository.js'
import type { UserRole } from '../users/user.model.js'
import {
  EnrollmentRepository,
  type IEnrollmentRepository,
} from '../enrollments/enrollment.repository.js'
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'

import type { Question } from './question.model.js'
import {
  QuestionRepository,
  type IQuestionRepository,
} from './question.repository.js'
import type { Quiz } from './quiz.model.js'
import type {
  QuizQuestionResult,
  QuizSkillResult,
} from './quiz-attempt.model.js'
import {
  QuizRepository,
  type CreateQuizRecord,
  type IQuizRepository,
  type UpdateQuizRecord,
} from './quiz.repository.js'

export interface QuizServiceDeps {
  quizzes?: IQuizRepository
  questions?: IQuestionRepository
  courses?: ICourseRepository
  enrollments?: IEnrollmentRepository
  audit?: IAuthAuditRepository
}

interface LearnerQuiz {
  quiz: Quiz
  questions: Question[]
}

export class QuizService {
  private readonly quizzes: IQuizRepository
  private readonly questions: IQuestionRepository
  private readonly courses: ICourseRepository
  private readonly enrollments: IEnrollmentRepository
  private readonly audit: IAuthAuditRepository

  constructor(deps: QuizServiceDeps = {}) {
    this.quizzes = deps.quizzes ?? new QuizRepository()
    this.questions = deps.questions ?? new QuestionRepository()
    this.courses = deps.courses ?? new CourseRepository()
    this.enrollments = deps.enrollments ?? new EnrollmentRepository()
    this.audit = deps.audit ?? new AuthAuditRepository()
  }

  // ---------------- Lecture ----------------

  async listByLesson(lessonId: string, includeUnpublished = false) {
    const quizzes = await this.quizzes.listByLesson(lessonId)
    return quizzes
      .filter((quiz) => includeUnpublished || quiz.isPublished)
      .map((quiz) => quiz.toSafeJSON())
  }

  /** Quiz jouable par un apprenant : les réponses ne sont jamais exposées. */
  async getForLearner(id: string) {
    const quiz = await this.requireQuiz(id)

    if (!quiz.isPublished) {
      throw new NotFoundError('Quiz introuvable.')
    }

    const activeQuestions = this.activeQuestions(quiz)

    return {
      quiz: quiz.toSafeJSON(),
      question_count: activeQuestions.length,
      questions: activeQuestions.map((question) => question.toPublicJSON()),
    }
  }

  /** Quiz complet pour l'enseignant propriétaire ou un administrateur. */
  async getForEditor(actorId: string, role: UserRole, id: string) {
    const quiz = await this.requireQuiz(id)
    await this.assertCanManageQuiz(actorId, role, quiz)

    const entries = quiz.quizQuestions ?? []

    return {
      ...quiz.toSafeJSON(),
      question_ids: entries.map((entry) => entry.questionId),
      questions: entries
        .map((entry) => entry.question)
        .filter((question): question is Question => Boolean(question))
        .map((question) => question.toSafeJSON()),
    }
  }

  // ---------------- CRUD (enseignant / admin) ----------------

  async create(actorId: string, role: UserRole, input: CreateQuizRecord) {
    await this.assertCanManageLesson(actorId, role, input.lessonId)
    await this.assertQuestionsExist(input.questionIds)

    const quiz = await this.quizzes.create({ ...input, createdBy: actorId })

    await this.recordAudit(actorId, 'quiz.created', {
      quiz_id: quiz.id,
      lesson_id: quiz.lessonId,
      title: quiz.title,
    })

    return this.editorPayload(quiz)
  }

  async update(
    actorId: string,
    role: UserRole,
    id: string,
    input: UpdateQuizRecord,
  ) {
    const quiz = await this.requireQuiz(id)
    await this.assertCanManageQuiz(actorId, role, quiz)

    if (input.questionIds !== undefined) {
      await this.assertQuestionsExist(input.questionIds)
    }

    const updated = await this.quizzes.update(id, input)
    if (!updated) throw new NotFoundError('Quiz introuvable.')

    await this.recordAudit(actorId, 'quiz.updated', {
      quiz_id: id,
      changes: input,
    })

    return this.editorPayload(updated)
  }

  async remove(actorId: string, role: UserRole, id: string) {
    const quiz = await this.requireQuiz(id)
    await this.assertCanManageQuiz(actorId, role, quiz)

    const deleted = await this.quizzes.delete(id)
    if (!deleted) throw new NotFoundError('Quiz introuvable.')

    await this.recordAudit(actorId, 'quiz.deleted', { quiz_id: id })

    return { message: 'Quiz supprimé.' }
  }

  // ---------------- Tentatives ----------------

  async startAttempt(userId: string, quizId: string) {
    const quiz = await this.requireQuiz(quizId)

    if (!quiz.isPublished) {
      throw new NotFoundError('Quiz introuvable.')
    }

    const pool = this.activeQuestions(quiz)
    if (pool.length === 0) {
      throw new BadRequestError("Ce quiz ne contient aucune question active.")
    }

    let selected = quiz.randomize ? shuffle(pool) : [...pool]

    if (quiz.questionCount && quiz.questionCount > 0) {
      selected = selected.slice(0, Math.min(quiz.questionCount, selected.length))
    }

    const attempt = await this.quizzes.createAttempt({
      quizId,
      userId,
      questionIds: selected.map((question) => question.id),
      total: selected.length,
      startedAt: new Date(),
    })

    return {
      attempt: attempt.toSummaryJSON(),
      quiz: quiz.toSafeJSON(),
      questions: selected.map((question) => question.toPublicJSON()),
    }
  }

  async submitAttempt(
    userId: string,
    quizId: string,
    attemptId: string,
    answers: Record<string, number[]>,
  ) {
    const quiz = await this.requireQuiz(quizId)
    const attempt = await this.quizzes.findAttempt(attemptId)

    if (!attempt || attempt.quizId !== quizId || attempt.userId !== userId) {
      throw new NotFoundError('Tentative introuvable.')
    }

    if (attempt.completedAt) {
      throw new BadRequestError('Cette tentative est déjà terminée.')
    }

    const questionIds = attempt.questionIds ?? []
    const questions = await this.questions.findByIds(questionIds)
    const questionById = new Map(
      questions.map((question) => [question.id, question]),
    )

    const results: QuizQuestionResult[] = []
    const skillCounts = new Map<string, { correct: number; total: number }>()
    let correctCount = 0

    for (const questionId of questionIds) {
      const question = questionById.get(questionId)

      if (!question) {
        results.push({
          question_id: questionId,
          prompt: 'Question indisponible.',
          options: [],
          selected_options: [],
          correct_options: [],
          is_correct: false,
          explanation: null,
          skill: 'Inconnue',
          technology: 'Inconnue',
        })

        const fallback = skillCounts.get('Inconnue') ?? { correct: 0, total: 0 }
        fallback.total += 1
        skillCounts.set('Inconnue', fallback)
        continue
      }

      const selected = normalizeSelection(answers[questionId], question.options.length)
      const expected = normalizeSelection(
        question.correctOptions,
        question.options.length,
      )
      const isCorrect = sameSelection(selected, expected)

      if (isCorrect) correctCount += 1

      results.push({
        question_id: question.id,
        prompt: question.prompt,
        options: question.options,
        selected_options: selected,
        correct_options: expected,
        is_correct: isCorrect,
        explanation: question.explanation,
        skill: question.skill,
        technology: question.technology,
      })

      const counts = skillCounts.get(question.skill) ?? {
        correct: 0,
        total: 0,
      }
      counts.total += 1
      if (isCorrect) counts.correct += 1
      skillCounts.set(question.skill, counts)
    }

    const total = questionIds.length
    const score = total === 0 ? 0 : Math.round((correctCount / total) * 100)
    const passed = score >= quiz.passScore

    const skillResults: QuizSkillResult[] = [...skillCounts.entries()]
      .map(([skill, counts]) => ({
        skill,
        correct: counts.correct,
        total: counts.total,
        percentage:
          counts.total === 0
            ? 0
            : Math.round((counts.correct / counts.total) * 100),
      }))
      .sort((a, b) => a.skill.localeCompare(b.skill))

    const completed = await this.quizzes.completeAttempt(attemptId, {
      answers,
      correctCount,
      score,
      passed,
      results,
      skillResults,
      completedAt: new Date(),
    })

    if (!completed) throw new NotFoundError('Tentative introuvable.')

    let progress: {
      lesson_id: string
      completed: boolean
      completed_at: Date | null
    } | null = null

    if (passed) {
      try {
        progress = await this.markLessonComplete(userId, quiz.lessonId)
      } catch {
        // La progression ne bloque pas la correction.
      }
    }

    await this.recordAudit(userId, 'quiz.attempt.submitted', {
      quiz_id: quizId,
      attempt_id: attemptId,
      score,
      passed,
    })

    return {
      attempt: this.attemptPayload(completed),
      quiz: quiz.toSafeJSON(),
      results,
      skill_results: skillResults,
      score,
      correct_count: correctCount,
      total,
      passed,
      progress,
    }
  }

  async listMyAttempts(userId: string, quizId?: string) {
    const attempts = quizId
      ? await this.quizzes.listAttemptsByQuizAndUser(quizId, userId)
      : await this.quizzes.listAttemptsByUser(userId)

    return attempts.map((attempt) => ({
      ...this.attemptPayload(attempt),
      quiz: attempt.quiz
        ? {
            id: attempt.quiz.id,
            title: attempt.quiz.title,
            lesson_id: attempt.quiz.lessonId,
            pass_score: attempt.quiz.passScore,
          }
        : null,
    }))
  }

  /** Résultats agrégés par compétence pour un apprenant. */
  async resultsBySkill(userId: string) {
    const attempts = await this.quizzes.listAttemptsByUser(userId)
    const counts = new Map<string, { correct: number; total: number }>()
    let correct = 0
    let total = 0

    for (const attempt of attempts) {
      for (const result of attempt.skillResults ?? []) {
        const entry = counts.get(result.skill) ?? { correct: 0, total: 0 }
        entry.correct += result.correct
        entry.total += result.total
        counts.set(result.skill, entry)
      }

      correct += attempt.correctCount
      total += attempt.total
    }

    const skills = [...counts.entries()]
      .map(([skill, entry]) => ({
        skill,
        correct: entry.correct,
        total: entry.total,
        percentage:
          entry.total === 0
            ? 0
            : Math.round((entry.correct / entry.total) * 100),
      }))
      .sort((a, b) => b.percentage - a.percentage || a.skill.localeCompare(b.skill))

    return {
      attempts: attempts.length,
      correct,
      total,
      percentage: total === 0 ? 0 : Math.round((correct / total) * 100),
      skills,
    }
  }

  async listAttemptsForManager(
    actorId: string,
    role: UserRole,
    quizId: string,
  ) {
    const quiz = await this.requireQuiz(quizId)
    await this.assertCanManageQuiz(actorId, role, quiz)

    const attempts = await this.quizzes.listAttemptsByQuiz(quizId)
    return attempts.map((attempt) => ({
      ...this.attemptPayload(attempt),
      user_id: attempt.userId,
    }))
  }

  // ---------------- Interne ----------------

  private activeQuestions(quiz: Quiz): Question[] {
    return (quiz.quizQuestions ?? [])
      .map((entry) => entry.question)
      .filter((question): question is Question => Boolean(question))
      .filter((question) => question.isActive)
  }

  private editorPayload(quiz: Quiz) {
    const entries = quiz.quizQuestions ?? []

    return {
      ...quiz.toSafeJSON(),
      question_ids: entries.map((entry) => entry.questionId),
      questions: entries
        .map((entry) => entry.question)
        .filter((question): question is Question => Boolean(question))
        .map((question) => question.toSafeJSON()),
    }
  }

  private attemptPayload(attempt: import('./quiz-attempt.model.js').QuizAttempt) {
    return attempt.toSafeJSON()
  }

  private async requireQuiz(id: string): Promise<Quiz> {
    const quiz = await this.quizzes.findById(id)
    if (!quiz) throw new NotFoundError('Quiz introuvable.')
    return quiz
  }

  private async assertQuestionsExist(questionIds: string[]): Promise<void> {
    const found = await this.questions.findByIds(questionIds)
    if (found.length !== questionIds.length) {
      throw new BadRequestError(
        'Une ou plusieurs questions sélectionnées sont introuvables.',
      )
    }
  }

  private async assertCanManageQuiz(
    actorId: string,
    role: UserRole,
    quiz: Quiz,
  ): Promise<void> {
    await this.assertCanManageLesson(actorId, role, quiz.lessonId)
  }

  private async assertCanManageLesson(
    actorId: string,
    role: UserRole,
    lessonId: string,
  ): Promise<void> {
    const lesson = await this.courses.findLessonById(lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')

    const course = await this.courses.findCourseByModuleId(lesson.moduleId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    if (role === 'admin') return

    if (role !== 'teacher' || course.creatorId !== actorId) {
      throw new ForbiddenError(
        'Vous ne pouvez modifier que les quiz de vos propres cours.',
        undefined,
      )
    }
  }

  private async markLessonComplete(
    userId: string,
    lessonId: string,
  ): Promise<{
    lesson_id: string
    completed: boolean
    completed_at: Date | null
  } | null> {
    const lesson = await this.courses.findLessonById(lessonId)
    if (!lesson) return null

    const course = await this.courses.findCourseByModuleId(lesson.moduleId)
    if (!course) return null

    const enrollment = await this.enrollments.findByCourseAndLearner(
      course.id,
      userId,
    )
    if (!enrollment) return null

    const progress = await this.enrollments.updateLessonProgress(
      enrollment.id,
      lessonId,
    )

    return {
      lesson_id: progress.lessonId,
      completed: progress.completed,
      completed_at: progress.completedAt,
    }
  }

  private async recordAudit(
    userId: string,
    eventType: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.audit.create({ userId, eventType, metadata })
    } catch {
      // Une erreur d'audit ne bloque pas l'opération principale.
    }
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = copy[index] as T
    copy[index] = copy[swapIndex] as T
    copy[swapIndex] = current
  }

  return copy
}

function normalizeSelection(
  selection: number[] | undefined,
  optionCount: number,
): number[] {
  if (!Array.isArray(selection)) return []

  return [...new Set(selection)].filter(
    (index) => Number.isInteger(index) && index >= 0 && index < optionCount,
  ).sort((a, b) => a - b)
}

function sameSelection(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  return a.every((value, index) => value === b[index])
}
