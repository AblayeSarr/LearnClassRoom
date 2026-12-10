import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { Question } from './question.model.js'
import type { IQuestionRepository } from './question.repository.js'
import type { Quiz } from './quiz.model.js'
import type { QuizAttempt } from './quiz-attempt.model.js'
import {
  QuizService,
  type QuizServiceDeps,
} from './quiz.service.js'
import type { IQuizRepository } from './quiz.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { IAuthAuditRepository } from '../auth/auth-audit.repository.js'

interface QuestionInput {
  id: string
  prompt?: string
  options?: string[]
  correctOptions?: number[]
  skill?: string
  technology?: string
  isActive?: boolean
  explanation?: string | null
}

function makeQuestion(input: QuestionInput): Question {
  const prompt = input.prompt ?? `Question ${input.id}`
  const options = input.options ?? ['A', 'B']
  const correctOptions = input.correctOptions ?? [0]
  const skill = input.skill ?? 'JavaScript'
  const technology = input.technology ?? 'JavaScript'
  const isActive = input.isActive ?? true
  const explanation = input.explanation ?? null

  return {
    id: input.id,
    prompt,
    options,
    correctOptions,
    skill,
    technology,
    isActive,
    explanation,
    type: 'single',
    toPublicJSON: () => ({
      id: input.id,
      prompt,
      options,
      skill,
      technology,
      type: 'single',
    }),
    toSafeJSON: () => ({
      id: input.id,
      prompt,
      options,
      correct_options: correctOptions,
      skill,
      technology,
      is_active: isActive,
      explanation,
      type: 'single',
    }),
  } as unknown as Question
}

interface QuizInput {
  id?: string
  lessonId?: string
  questions?: Question[]
  isPublished?: boolean
  randomize?: boolean
  questionCount?: number | null
  passScore?: number
}

function makeQuiz(input: QuizInput = {}): Quiz {
  const id = input.id ?? 'quiz-1'
  const lessonId = input.lessonId ?? 'lesson-1'
  const questions = input.questions ?? []
  const isPublished = input.isPublished ?? true
  const randomize = input.randomize ?? false
  const questionCount = input.questionCount ?? null
  const passScore = input.passScore ?? 60

  return {
    id,
    lessonId,
    title: 'Quiz de test',
    isPublished,
    randomize,
    questionCount,
    passScore,
    quizQuestions: questions.map((question, index) => ({
      questionId: question.id,
      question,
      position: index,
    })),
    toSafeJSON: () => ({
      id,
      title: 'Quiz de test',
      lesson_id: lessonId,
      is_published: isPublished,
      randomize,
      question_count: questionCount,
      pass_score: passScore,
    }),
  } as unknown as Quiz
}

interface AttemptInput {
  id?: string
  quizId?: string
  userId?: string
  questionIds: string[]
  completedAt?: Date | null
  score?: number
  passed?: boolean
}

function makeAttempt(input: AttemptInput): QuizAttempt {
  const id = input.id ?? 'attempt-1'
  const quizId = input.quizId ?? 'quiz-1'
  const userId = input.userId ?? 'learner-1'
  const completedAt = input.completedAt ?? null
  const score = input.score ?? 0
  const passed = input.passed ?? false

  return {
    id,
    quizId,
    userId,
    questionIds: input.questionIds,
    total: input.questionIds.length,
    completedAt,
    correctCount: 0,
    score,
    passed,
    results: null,
    skillResults: null,
    quiz: null,
    toSummaryJSON: () => ({
      id,
      quiz_id: quizId,
      total: input.questionIds.length,
      started_at: new Date('2026-01-01T10:00:00Z'),
    }),
    toSafeJSON: () => ({
      id,
      quiz_id: quizId,
      user_id: userId,
      total: input.questionIds.length,
      completed_at: completedAt,
      score,
      passed,
      correct_count: 0,
      results: null,
      skill_results: null,
    }),
  } as unknown as QuizAttempt
}

describe('QuizService', () => {
  const quizzes = {
    findById: vi.fn(),
    listByLesson: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    createAttempt: vi.fn(),
    findAttempt: vi.fn(),
    completeAttempt: vi.fn(),
    listAttemptsByQuizAndUser: vi.fn(),
    listAttemptsByUser: vi.fn(),
    listAttemptsByQuiz: vi.fn(),
  }

  const questions = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    countByTechnology: vi.fn(),
  }

  const courses = {
    findLessonById: vi.fn(),
    findCourseByModuleId: vi.fn(),
  }

  const enrollments = {
    findByCourseAndLearner: vi.fn(),
    updateLessonProgress: vi.fn(),
  }

  const audit = {
    create: vi.fn(),
  }

  let service: QuizService

  const questionA = makeQuestion({
    id: 'q-a',
    prompt: 'Question A',
    correctOptions: [0],
    skill: 'JavaScript',
  })
  const questionB = makeQuestion({
    id: 'q-b',
    prompt: 'Question B',
    correctOptions: [1],
    skill: 'CSS',
  })
  const inactiveQuestion = makeQuestion({
    id: 'q-off',
    isActive: false,
  })

  beforeEach(() => {
    vi.clearAllMocks()

    courses.findLessonById.mockResolvedValue({
      id: 'lesson-1',
      moduleId: 'module-1',
    })
    courses.findCourseByModuleId.mockResolvedValue({
      id: 'course-1',
      creatorId: 'teacher-1',
    })
    enrollments.findByCourseAndLearner.mockResolvedValue({
      id: 'enrollment-1',
    })
    enrollments.updateLessonProgress.mockResolvedValue({
      lessonId: 'lesson-1',
      completed: true,
      completedAt: new Date('2026-01-02T10:00:00Z'),
    })
    audit.create.mockResolvedValue(undefined)

    service = new QuizService({
      quizzes: quizzes as unknown as IQuizRepository,
      questions: questions as unknown as IQuestionRepository,
      courses: courses as unknown as ICourseRepository,
      enrollments: enrollments as unknown as IEnrollmentRepository,
      audit: audit as unknown as IAuthAuditRepository,
    } satisfies QuizServiceDeps)
  })

  it('ne divulgue jamais les réponses dans le quiz apprenant', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({
        questions: [questionA, questionB, inactiveQuestion],
      }),
    )

    const result = await service.getForLearner('quiz-1')

    expect(result.questions).toHaveLength(2)
    expect(result.question_count).toBe(2)
    expect(result.questions[0]).not.toHaveProperty('correct_options')
    expect(result.questions[0]).not.toHaveProperty('explanation')
    expect(result.questions.map((question) => question.id)).toEqual([
      'q-a',
      'q-b',
    ])
  })

  it('limite la tentative au nombre de questions demandé', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({
        questions: [questionA, questionB],
        questionCount: 1,
      }),
    )
    const attempt = makeAttempt({ questionIds: ['q-a'] })
    quizzes.createAttempt.mockResolvedValue(attempt)

    const result = await service.startAttempt('learner-1', 'quiz-1')

    expect(quizzes.createAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        quizId: 'quiz-1',
        userId: 'learner-1',
        questionIds: ['q-a'],
        total: 1,
      }),
    )
    expect(result.questions).toHaveLength(1)
    expect(result.questions[0]).not.toHaveProperty('correct_options')
  })

  it('corrige une tentative et agrège les résultats par compétence', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({
        questions: [questionA, questionB],
        passScore: 60,
      }),
    )
    quizzes.findAttempt.mockResolvedValue(
      makeAttempt({ questionIds: ['q-a', 'q-b'] }),
    )
    questions.findByIds.mockResolvedValue([questionA, questionB])
    quizzes.completeAttempt.mockImplementation(
      async (_id: string, data: Record<string, unknown>) =>
        makeAttempt({
          questionIds: ['q-a', 'q-b'],
          score: data.score as number,
          passed: data.passed as boolean,
          completedAt: new Date('2026-01-02T10:00:00Z'),
        }),
    )

    const result = await service.submitAttempt('learner-1', 'quiz-1', 'attempt-1', {
      'q-a': [0],
      'q-b': [0],
    })

    expect(result.score).toBe(50)
    expect(result.correct_count).toBe(1)
    expect(result.total).toBe(2)
    expect(result.passed).toBe(false)
    expect(result.progress).toBeNull()
    expect(result.skill_results).toEqual([
      { skill: 'CSS', correct: 0, total: 1, percentage: 0 },
      { skill: 'JavaScript', correct: 1, total: 1, percentage: 100 },
    ])
    expect(result.results[0]).toMatchObject({
      question_id: 'q-a',
      is_correct: true,
    })
    expect(result.results[1]).toMatchObject({
      question_id: 'q-b',
      is_correct: false,
    })
  })

  it('valide la leçon lorsque le score atteint le seuil', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({ questions: [questionA], passScore: 60 }),
    )
    quizzes.findAttempt.mockResolvedValue(
      makeAttempt({ questionIds: ['q-a'] }),
    )
    questions.findByIds.mockResolvedValue([questionA])
    quizzes.completeAttempt.mockImplementation(
      async (_id: string, data: Record<string, unknown>) =>
        makeAttempt({
          questionIds: ['q-a'],
          score: data.score as number,
          passed: data.passed as boolean,
          completedAt: new Date('2026-01-02T10:00:00Z'),
        }),
    )

    const result = await service.submitAttempt('learner-1', 'quiz-1', 'attempt-1', {
      'q-a': [0],
    })

    expect(result.passed).toBe(true)
    expect(enrollments.updateLessonProgress).toHaveBeenCalledWith(
      'enrollment-1',
      'lesson-1',
    )
    expect(result.progress).toMatchObject({
      lesson_id: 'lesson-1',
      completed: true,
    })
  })

  it('refuse la tentative d’un autre apprenant', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({ questions: [questionA] }),
    )
    quizzes.findAttempt.mockResolvedValue(
      makeAttempt({ questionIds: ['q-a'], userId: 'learner-2' }),
    )

    await expect(
      service.submitAttempt('learner-1', 'quiz-1', 'attempt-1', {}),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(quizzes.completeAttempt).not.toHaveBeenCalled()
  })

  it('refuse une tentative déjà terminée', async () => {
    quizzes.findById.mockResolvedValue(
      makeQuiz({ questions: [questionA] }),
    )
    quizzes.findAttempt.mockResolvedValue(
      makeAttempt({
        questionIds: ['q-a'],
        completedAt: new Date('2026-01-02T10:00:00Z'),
      }),
    )

    await expect(
      service.submitAttempt('learner-1', 'quiz-1', 'attempt-1', {}),
    ).rejects.toThrow('déjà terminée')
  })

  it('agrège les statistiques par compétence sur toutes les tentatives', async () => {
    quizzes.listAttemptsByUser.mockResolvedValue([
      {
        ...makeAttempt({ questionIds: ['q-a'], score: 100, passed: true }),
        correctCount: 1,
        total: 1,
        skillResults: [{ skill: 'JavaScript', correct: 1, total: 1, percentage: 100 }],
      },
      {
        ...makeAttempt({ questionIds: ['q-a', 'q-b'], score: 50, passed: false }),
        correctCount: 1,
        total: 2,
        skillResults: [
          { skill: 'JavaScript', correct: 0, total: 1, percentage: 0 },
          { skill: 'CSS', correct: 1, total: 1, percentage: 100 },
        ],
      },
    ])

    const result = await service.resultsBySkill('learner-1')

    expect(result.attempts).toBe(2)
    expect(result.correct).toBe(2)
    expect(result.total).toBe(3)
    expect(result.percentage).toBe(67)
    expect(result.skills).toEqual([
      { skill: 'CSS', correct: 1, total: 1, percentage: 100 },
      { skill: 'JavaScript', correct: 1, total: 2, percentage: 50 },
    ])
  })

  it('interdit à un enseignant de gérer le quiz d’un autre cours', async () => {
    quizzes.findById.mockResolvedValue(makeQuiz({ questions: [questionA] }))

    await expect(
      service.update('teacher-2', 'teacher', 'quiz-1', { title: 'Nouveau' }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(quizzes.update).not.toHaveBeenCalled()
  })
})
