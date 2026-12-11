
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Op } from 'sequelize'

import { Course, type CourseStatus, type CourseLevel } from './course.model.js'
import { User } from '../users/user.model.js'
import { CourseRepository } from './course.repository.js'

describe('CourseRepository', () => {
  const repository = new CourseRepository()

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('listManaged', () => {
    it('doit charger les cours avec les informations sécurisées de leur créateur', async () => {
      const findAndCountAllSpy = vi
        .spyOn(Course, 'findAndCountAll')
        .mockResolvedValue({
          rows: [],
          count: 0,
        } as never)

      const result = await repository.listManaged({
        page: 1,
        perPage: 20,
      })

      expect(result).toEqual({
        rows: [],
        count: 0,
      })

      expect(findAndCountAllSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'name', 'role'],
              required: false,
            },
          ],
        }),
      )
    })

    it('doit appliquer les filtres, la recherche et la pagination', async () => {
      const findAndCountAllSpy = vi
        .spyOn(Course, 'findAndCountAll')
        .mockResolvedValue({
          rows: [],
          count: 0,
        } as never)

      const input = {
        page: 2,
        perPage: 10,
        search: 'JavaScript',
        status: 'draft' as CourseStatus,
        level: 'beginner' as CourseLevel,
        creatorId: 'teacher-1',
      }

      await repository.listManaged(input)

      expect(findAndCountAllSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            [Op.and]: [
              { status: 'draft' },
              { level: 'beginner' },
              { creatorId: 'teacher-1' },
              {
                [Op.or]: [
                  {
                    title: {
                      [Op.like]: '%JavaScript%',
                    },
                  },
                  {
                    description: {
                      [Op.like]: '%JavaScript%',
                    },
                  },
                ],
              },
            ],
          },
          limit: 10,
          offset: 10,
          order: [['createdAt', 'DESC']],
        }),
      )
    })

    it('doit appliquer le filtre par domaine', async () => {
      const findAndCountAllSpy = vi
        .spyOn(Course, 'findAndCountAll')
        .mockResolvedValue({
          rows: [],
          count: 0,
        } as never)

      await repository.list({ page: 1, perPage: 20, domain: 'data' })

      const options = findAndCountAllSpy.mock.calls[0]?.[0]

      expect(options?.where).toEqual({
        [Op.and]: [expect.anything()],
      })
    })
  })

  describe('list', () => {
    it('doit conserver la liste publique sans charger le créateur', async () => {
      const findAndCountAllSpy = vi
        .spyOn(Course, 'findAndCountAll')
        .mockResolvedValue({
          rows: [],
          count: 0,
        } as never)

      await repository.list({
        page: 1,
        perPage: 20,
      })

      expect(findAndCountAllSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 20,
          offset: 0,
          order: [['createdAt', 'DESC']],
        }),
      )

      const options = findAndCountAllSpy.mock.calls[0]?.[0]

      expect(options?.include).toBeUndefined()
    })
  })
})
