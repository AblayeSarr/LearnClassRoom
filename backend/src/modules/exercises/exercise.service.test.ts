import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ExerciseService } from './exercise.service.js'
import type { IExerciseRepository } from './exercise.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IAuthAuditRepository } from '../auth/auth-audit.repository.js'
import type { ExerciseRunnerService, ExerciseRunResult } from './exercise-runner.service.js'
import { ForbiddenError, NotFoundError } from '../../shared/errors.js'

const exercise = {
  id: 'ex-1',
  lessonId: 'lesson-1',
  title: 'Addition',
  instructions: null,
  language: 'javascript',
  starterCode: null,
  tests: [],
  position: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  toSafeJSON: () => ({ id: 'ex-1' }),
}

function makeRepo(overrides: Partial<IExerciseRepository> = {}): IExerciseRepository {
  return {
    findById: vi.fn().mockResolvedValue(exercise),
    create: vi.fn().mockResolvedValue(exercise),
    update: vi.fn().mockResolvedValue(exercise),
    delete: vi.fn().mockResolvedValue(true),
    createSubmission: vi.fn().mockResolvedValue({ id: 'sub-1', toSafeJSON: () => ({ id: 'sub-1' }) }),
    listSubmissions: vi.fn().mockResolvedValue([]),
    listUserSubmissions: vi.fn().mockResolvedValue([]),
    ...overrides,
  }
}

const course = { id: 'course-1', creatorId: 'teacher-1' }

function makeCourses(overrides: Partial<ICourseRepository> = {}): ICourseRepository {
  return {
    findLessonById: vi.fn().mockResolvedValue({ id: 'lesson-1', moduleId: 'module-1' }),
    findCourseByModuleId: vi.fn().mockResolvedValue(course),
    ...overrides,
  } as unknown as ICourseRepository
}

const audit: IAuthAuditRepository = { create: vi.fn().mockResolvedValue(undefined), listForUser: vi.fn() }

const enrollments = {
  findByCourseAndLearner: vi.fn().mockResolvedValue({ id: 'enr-1', courseId: 'course-1', learnerId: 'learner-1' }),
  updateLessonProgress: vi.fn().mockResolvedValue({ lessonId: 'lesson-1', completed: true, completedAt: new Date(), enrollmentId: 'enr-1' }),
  findByCourse: vi.fn(), findByLearner: vi.fn(), findByIdAndLearner: vi.fn(), findLessonInCourse: vi.fn(), countByCourse: vi.fn(), create: vi.fn(),
}

const runResult: ExerciseRunResult = {
  success: true, all_passed: true, language: 'javascript', tests: [], passed: 0, failed: 0, total: 0,
  errors: [], stdout: '', stderr: '', duration_ms: 1,
}

const runner = { run: vi.fn().mockResolvedValue(runResult) } as unknown as ExerciseRunnerService

describe('ExerciseService', () => {
  let exercises: IExerciseRepository
  let service: ExerciseService

  beforeEach(() => {
    vi.clearAllMocks()
    exercises = makeRepo()
    service = new ExerciseService({ exercises, courses: makeCourses(), audit, runner, enrollments })
  })

  it('get renvoie l\'exercice ou NotFound', async () => {
    await expect(service.get('ex-1')).resolves.toBe(exercise)
    const notFound = new ExerciseService({ exercises: makeRepo({ findById: vi.fn().mockResolvedValue(null) }), courses: makeCourses(), audit, runner, enrollments })
    await expect(notFound.get('x')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('create autorise le propriétaire (teacher)', async () => {
    await service.create('teacher-1', 'teacher', { lessonId: 'lesson-1', title: 'Exo' })
    expect(exercises.create).toHaveBeenCalled()
  })

  it('create autorise admin', async () => {
    await service.create('admin-1', 'admin', { lessonId: 'lesson-1', title: 'Exo' })
    expect(exercises.create).toHaveBeenCalled()
  })

  it('create refuse un teacher qui n\'est pas propriétaire', async () => {
    await expect(service.create('teacher-2', 'teacher', { lessonId: 'lesson-1', title: 'Exo' })).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('create refuse un learner', async () => {
    await expect(service.create('learner-1', 'learner', { lessonId: 'lesson-1', title: 'Exo' })).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('create renvoie NotFound si la leçon n\'existe pas', async () => {
    const svc = new ExerciseService({ exercises, courses: makeCourses({ findLessonById: vi.fn().mockResolvedValue(null) }), audit, runner, enrollments })
    await expect(svc.create('teacher-1', 'teacher', { lessonId: 'x', title: 'Exo' })).rejects.toBeInstanceOf(NotFoundError)
  })

  it('submit exécute, vérifie et enregistre la soumission', async () => {
    const res = await service.submit('learner-1', 'ex-1', 'console.log(1)')
    expect(runner.run).toHaveBeenCalled()
    expect(exercises.createSubmission).toHaveBeenCalledWith(expect.objectContaining({
      exerciseId: 'ex-1', userId: 'learner-1', passed: true,
    }))
    expect(res.all_passed).toBe(true)
    expect(res.submission_id).toBe('sub-1')
  })

  it('submit enregistre passed=false si un test échoue', async () => {
    ;(runner.run as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ...runResult, all_passed: false, failed: 1, total: 1 })
    await service.submit('learner-1', 'ex-1', 'nope')
    expect(exercises.createSubmission).toHaveBeenCalledWith(expect.objectContaining({ passed: false }))
  })

  it('met à jour la progression de la leçon quand tous les tests sont réussis', async () => {
    await service.submit('learner-1', 'ex-1', 'code')
    expect(enrollments.findByCourseAndLearner).toHaveBeenCalledWith('course-1', 'learner-1')
    expect(enrollments.updateLessonProgress).toHaveBeenCalledWith('enr-1', 'lesson-1')
  })

  it('ne met pas à jour la progression si un test échoue', async () => {
    ;(runner.run as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ...runResult, all_passed: false })
    await service.submit('learner-1', 'ex-1', 'nope')
    expect(enrollments.updateLessonProgress).not.toHaveBeenCalled()
  })

  it('listMySubmissions renvoie les soumissions de l\'utilisateur', async () => {
    await service.listMySubmissions('learner-1', 'ex-1')
    expect(exercises.listUserSubmissions).toHaveBeenCalledWith('ex-1', 'learner-1')
  })

  it('listSubmissions (teacher) vérifie la propriété', async () => {
    await service.listSubmissions('teacher-1', 'teacher', 'ex-1')
    expect(exercises.listSubmissions).toHaveBeenCalledWith('ex-1')
    await expect(service.listSubmissions('teacher-2', 'teacher', 'ex-1')).rejects.toBeInstanceOf(ForbiddenError)
  })
})
