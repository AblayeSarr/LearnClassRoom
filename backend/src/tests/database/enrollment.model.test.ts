
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest'

import {
  UniqueConstraintError,
  type Transaction,
} from 'sequelize'

import { testSequelize } from '../../database/sequelize.js'
import { initializeModels } from '../../database/models.js'

import { User } from '../../modules/users/user.model.js'
import { Course } from '../../modules/courses/course.model.js'
import { CourseModule } from '../../modules/courses/course-module.model.js'
import { Lesson } from '../../modules/courses/lesson.model.js'
import { Enrollment } from '../../modules/enrollments/enrollment.model.js'
import { LessonProgress } from '../../modules/enrollments/lesson-progress.model.js'

describe('Enrollment et LessonProgress - contraintes SQL', () => {
  let transaction: Transaction

  let learner: User
  let course: Course
  let lesson: Lesson
  let enrollment: Enrollment

  beforeAll(async () => {
    await testSequelize.authenticate()

    initializeModels(testSequelize)

    transaction = await testSequelize.transaction()

    const teacher = await User.create(
      {
        name: 'Enseignant de test',
        email: 'teacher-enrollment-test@example.com',
        passwordHash: 'test-password-hash',
        role: 'teacher',
      },
      { transaction },
    )

    learner = await User.create(
      {
        name: 'Apprenant de test',
        email: 'learner-enrollment-test@example.com',
        passwordHash: 'test-password-hash',
        role: 'learner',
      },
      { transaction },
    )

    course = await Course.create(
      {
        title: 'Cours de test des inscriptions',
        description: 'Cours utilisé pour les tests SQL',
        creatorId: teacher.id,
      },
      { transaction },
    )

    const module = await CourseModule.create(
      {
        courseId: course.id,
        title: 'Module de test',
      },
      { transaction },
    )

    lesson = await Lesson.create(
      {
        moduleId: module.id,
        title: 'Leçon de test',
        content: 'Contenu de test',
      },
      { transaction },
    )

    enrollment = await Enrollment.create(
      {
        courseId: course.id,
        learnerId: learner.id,
      },
      { transaction },
    )
  })

  afterAll(async () => {
    await transaction.rollback()
    await testSequelize.close()
  })

  it('doit créer une inscription en base de données', () => {
    expect(enrollment.id).toBeDefined()
    expect(enrollment.courseId).toBe(course.id)
    expect(enrollment.learnerId).toBe(learner.id)
  })

  it('doit refuser une deuxième inscription au même cours', async () => {
    await expect(
      Enrollment.create(
        {
          courseId: course.id,
          learnerId: learner.id,
        },
        { transaction },
      ),
    ).rejects.toBeInstanceOf(UniqueConstraintError)
  })

  it('doit enregistrer la progression d’une leçon', async () => {
    const progress = await LessonProgress.create(
      {
        enrollmentId: enrollment.id,
        lessonId: lesson.id,
        completed: true,
        completedAt: new Date(),
      },
      { transaction },
    )

    expect(progress.id).toBeDefined()
    expect(progress.enrollmentId).toBe(enrollment.id)
    expect(progress.lessonId).toBe(lesson.id)
    expect(progress.completed).toBe(true)
    expect(progress.completedAt).toBeInstanceOf(Date)
  })

  it('doit refuser une deuxième progression pour la même leçon', async () => {
    await expect(
      LessonProgress.create(
        {
          enrollmentId: enrollment.id,
          lessonId: lesson.id,
          completed: true,
          completedAt: new Date(),
        },
        { transaction },
      ),
    ).rejects.toBeInstanceOf(UniqueConstraintError)
  })
})
