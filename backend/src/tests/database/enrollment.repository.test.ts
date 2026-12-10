
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Enrollment } from '../../modules/enrollments/enrollment.model.js'
import type { IEnrollmentRepository } from '../../modules/enrollments/enrollment.repository.js'
import type { ICourseRepository } from '../../modules/courses/course.repository.js'
import type { IUserRepository } from '../../modules/users/user.repository.js'

import { EnrollmentService } from '../../modules/enrollments/enrollment.service.js'

describe('EnrollmentService', () => {
  let enrollments: IEnrollmentRepository
  let courses: ICourseRepository
  let users: IUserRepository
  let service: EnrollmentService

  const course = {
    id: 'course-1',
    status: 'published',
    creatorId: 'teacher-1',
  }

  const enrollmentDate = new Date('2026-11-17T10:00:00Z')

  const completedAt = new Date('2026-11-17T11:00:00Z')

  const enrollment = {
    id: 'enrollment-1',
    courseId: 'course-1',
    learnerId: 'learner-1',
    createdAt: enrollmentDate,
    toJSON: vi.fn().mockReturnValue({
      id: 'enrollment-1',
      courseId: 'course-1',
      learnerId: 'learner-1',
      createdAt: enrollmentDate,
    }),
  } as unknown as Enrollment

  const lesson = {
    id: 'lesson-1',
    title: 'Introduction à Node.js',
  } as Awaited<
    ReturnType<IEnrollmentRepository['findLessonInCourse']>
  >

  const progress = {
    enrollmentId: 'enrollment-1',
    lessonId: 'lesson-1',
    completed: true,
    completedAt,
  } as Awaited<
    ReturnType<IEnrollmentRepository['updateLessonProgress']>
  >

  beforeEach(() => {
    enrollments = {
      findByCourseAndLearner: vi.fn().mockResolvedValue(null),

      findByCourse: vi.fn().mockResolvedValue({
        rows: [],
        count: 0,
      }),

      findByLearner: vi.fn().mockResolvedValue([]),

      findByIdAndLearner: vi.fn().mockResolvedValue(enrollment),
      findLessonInCourse: vi.fn().mockResolvedValue(lesson),
      updateLessonProgress: vi.fn().mockResolvedValue(progress),

      create: vi.fn().mockResolvedValue(enrollment),
    } as unknown as IEnrollmentRepository

    courses = {
      findById: vi.fn().mockResolvedValue(course),
    } as unknown as ICourseRepository

    users = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as IUserRepository

    service = new EnrollmentService(enrollments, courses, users)
  })

  // INSCRIPTION D'UN APPRENANT

  it('permet à un apprenant de s’inscrire à un cours publié', async () => {
    const result = await service.enroll('course-1', 'learner-1')

    expect(courses.findById).toHaveBeenCalledWith('course-1')

    expect(enrollments.findByCourseAndLearner).toHaveBeenCalledWith(
      'course-1',
      'learner-1',
    )

    expect(enrollments.create).toHaveBeenCalledWith(
      'course-1',
      'learner-1',
    )

    expect(result).toEqual({
      id: 'enrollment-1',
      course_id: 'course-1',
      learner_id: 'learner-1',
      created_at: enrollmentDate,
    })
  })

  it('refuse l’inscription à un cours non publié', async () => {
    vi.mocked(courses.findById).mockResolvedValue({
      ...course,
      status: 'draft',
    } as Awaited<ReturnType<ICourseRepository['findById']>>)

    await expect(
      service.enroll('course-1', 'learner-1'),
    ).rejects.toMatchObject({
      message: 'Seuls les cours publiés sont accessibles à l’inscription.',
    })

    expect(enrollments.create).not.toHaveBeenCalled()
  })

  it('refuse une deuxième inscription au même cours', async () => {
    vi.mocked(enrollments.findByCourseAndLearner).mockResolvedValue(
      enrollment,
    )

    await expect(
      service.enroll('course-1', 'learner-1'),
    ).rejects.toMatchObject({
      message: 'Cet apprenant est déjà inscrit à ce cours.',
    })

    expect(enrollments.create).not.toHaveBeenCalled()
  })

  // INSCRIPTION PAR UN ENSEIGNANT

it('transmet la recherche et le filtre de progression au repository', async () => {
  const result = await service.getCourseEnrollments(
    'teacher-1',
    'teacher',
    'course-1',
    1,
    10,
    'Alpha',
    'completed',
  )

  expect(enrollments.findByCourse).toHaveBeenCalledWith(
    'course-1',
    1,
    10,
    'Alpha',
    'completed',
  )

  expect(result.pagination).toEqual({
    page: 1,
    per_page: 10,
    total: 0,
    total_pages: 0,
  })
})
  it('refuse à un enseignant d’inscrire un apprenant dans le cours d’un autre enseignant', async () => {
    await expect(
      service.enrollByStaff(
        'teacher-2',
        'teacher',
        'course-1',
        'learner-1',
      ),
    ).rejects.toMatchObject({
      message:
        'Vous ne pouvez inscrire des apprenants que dans vos propres cours.',
    })

    expect(users.findById).not.toHaveBeenCalled()
    expect(enrollments.create).not.toHaveBeenCalled()
  })

  it('refuse l’inscription lorsque l’apprenant est introuvable', async () => {
    vi.mocked(users.findById).mockResolvedValue(null)

    await expect(
      service.enrollByStaff(
        'teacher-1',
        'teacher',
        'course-1',
        'learner-inexistant',
      ),
    ).rejects.toMatchObject({
      message: 'Apprenant introuvable.',
    })

    expect(enrollments.create).not.toHaveBeenCalled()
  })

  it('refuse l’inscription d’un utilisateur qui n’est pas apprenant', async () => {
    vi.mocked(users.findById).mockResolvedValue({
      id: 'teacher-2',
      role: 'teacher',
    } as Awaited<ReturnType<IUserRepository['findById']>>)

    await expect(
      service.enrollByStaff(
        'teacher-1',
        'teacher',
        'course-1',
        'teacher-2',
      ),
    ).rejects.toMatchObject({
      message: 'L’utilisateur ciblé n’est pas un apprenant.',
    })

    expect(enrollments.create).not.toHaveBeenCalled()
  })

  // CONSULTATION DES INSCRIPTIONS

  it('permet à un enseignant de consulter les inscriptions de son propre cours', async () => {
    vi.mocked(enrollments.findByCourse).mockResolvedValue({
      rows: [enrollment],
      count: 1,
    })

    const result = await service.getCourseEnrollments(
      'teacher-1',
      'teacher',
      'course-1',
      1,
      20,
    )

    expect(enrollments.findByCourse).toHaveBeenCalledWith(
      'course-1',
      1,
      20,
      undefined,
      undefined,
    )

    expect(result).toEqual({
      enrollments: [enrollment.toJSON()],
      pagination: {
        page: 1,
        per_page: 20,
        total: 1,
        total_pages: 1,
      },
    })
  })

  it('transmet la recherche et le filtre de progression au repository', async () => {
    const result = await service.getCourseEnrollments(
      'teacher-1',
      'teacher',
      'course-1',
      1,
      10,
      'Alpha',
      'completed',
    )

    expect(enrollments.findByCourse).toHaveBeenCalledWith(
      'course-1',
      1,
      10,
      'Alpha',
      'completed',
    )

    expect(result.pagination).toEqual({
      page: 1,
      per_page: 10,
      total: 0,
      total_pages: 0,
    })
  })

  it('refuse à un enseignant de consulter les inscriptions du cours d’un autre enseignant', async () => {
    await expect(
      service.getCourseEnrollments(
        'teacher-2',
        'teacher',
        'course-1',
        1,
        20,
      ),
    ).rejects.toMatchObject({
      message:
        'Vous ne pouvez consulter que les inscriptions de vos propres cours.',
    })

    expect(enrollments.findByCourse).not.toHaveBeenCalled()
  })

  it('permet à un apprenant de consulter ses propres inscriptions', async () => {
    vi.mocked(enrollments.findByLearner).mockResolvedValue([enrollment])

    const result = await service.getMyEnrollments('learner-1')

    expect(enrollments.findByLearner).toHaveBeenCalledWith('learner-1')

    expect(result).toEqual([enrollment.toJSON()])
  })

  // GESTION DE LA PROGRESSION DES LEÇONS

  it('permet à un apprenant de terminer une leçon de son cours', async () => {
    const result = await service.updateLessonProgress(
      'learner-1',
      'enrollment-1',
      'lesson-1',
    )

    expect(enrollments.findByIdAndLearner).toHaveBeenCalledWith(
      'enrollment-1',
      'learner-1',
    )

    expect(enrollments.findLessonInCourse).toHaveBeenCalledWith(
      'lesson-1',
      'course-1',
    )

    expect(enrollments.updateLessonProgress).toHaveBeenCalledWith(
      'enrollment-1',
      'lesson-1',
    )

    expect(result).toEqual({
      enrollment_id: 'enrollment-1',
      lesson_id: 'lesson-1',
      completed: true,
      completed_at: completedAt,
    })
  })

  it('refuse de modifier la progression si l’inscription est introuvable', async () => {
    vi.mocked(enrollments.findByIdAndLearner).mockResolvedValue(null)

    await expect(
      service.updateLessonProgress(
        'learner-1',
        'enrollment-inexistante',
        'lesson-1',
      ),
    ).rejects.toMatchObject({
      message: 'Inscription introuvable.',
    })

    expect(enrollments.findLessonInCourse).not.toHaveBeenCalled()

    expect(enrollments.updateLessonProgress).not.toHaveBeenCalled()
  })

  it('refuse de terminer une leçon qui ne fait pas partie du cours', async () => {
    vi.mocked(enrollments.findLessonInCourse).mockResolvedValue(null)

    await expect(
      service.updateLessonProgress(
        'learner-1',
        'enrollment-1',
        'lesson-inexistante',
      ),
    ).rejects.toMatchObject({
      message: 'Leçon introuvable dans le cours concerné.',
    })

    expect(enrollments.updateLessonProgress).not.toHaveBeenCalled()
  })
})
