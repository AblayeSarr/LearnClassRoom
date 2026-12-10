
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { testSequelize } from '../../database/sequelize.js'
import { initializeModels } from '../../database/models.js'
import { Course } from '../../modules/courses/course.model.js'
import { CourseModule } from '../../modules/courses/course-module.model.js'
import { Lesson } from '../../modules/courses/lesson.model.js'
import type { Transaction } from 'sequelize'

describe('Lesson model - suppression logique', () => {
  let transaction: Transaction

  beforeAll(async () => {
    await testSequelize.authenticate()

    initializeModels(testSequelize)

    transaction = await testSequelize.transaction()
  })

  afterAll(async () => {
    await transaction.rollback()
    await testSequelize.close()
  })

  it('doit conserver la leçon après une suppression logique', async () => {
    const course = await Course.create(
      {
        title: 'Cours de test',
        description: 'Cours utilisé pour tester Lesson',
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

    const lesson = await Lesson.create(
      {
        moduleId: module.id,
        title: 'Leçon de test',
        content: 'Contenu de test',
      },
      { transaction },
    )

    await lesson.destroy({ transaction })

    const normalSearch = await Lesson.findByPk(lesson.id, {
      transaction,
    })

    const searchIncludingDeleted = await Lesson.findByPk(lesson.id, {
      paranoid: false,
      transaction,
    })

    expect(normalSearch).toBeNull()
    expect(searchIncludingDeleted).not.toBeNull()
    expect(searchIncludingDeleted?.deletedAt).toBeInstanceOf(Date)
  })
})
