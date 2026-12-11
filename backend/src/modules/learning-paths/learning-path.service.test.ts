import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../../shared/errors.js'
import { LearningPathService } from './learning-path.service.js'
import type { ILearningPathRepository } from './learning-path.repository.js'

describe('LearningPathService', () => {
  const path = {
    id: 'path-1',
    slug: 'frontend',
    title: 'Parcours Frontend',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'path-1',
      slug: 'frontend',
      title: 'Parcours Frontend',
      technologies: ['HTML', 'CSS', 'JavaScript'],
    }),
  }

  const publishedCourse = {
    status: 'published',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'course-1',
      title: 'HTML et CSS',
      status: 'published',
    }),
  }

  const draftCourse = {
    status: 'draft',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'course-2',
      title: 'Brouillon',
      status: 'draft',
    }),
  }

  const paths = {
    findAll: vi.fn(),
    findBySlug: vi.fn(),
    findCourses: vi.fn(),
    findCoursesByPathIds: vi.fn(),
  }

  let service: LearningPathService

  beforeEach(() => {
    vi.clearAllMocks()

    paths.findAll.mockResolvedValue([path])
    paths.findBySlug.mockResolvedValue(path)
    paths.findCourses.mockResolvedValue([
      { course: publishedCourse, position: 1, isRequired: true },
      { course: draftCourse, position: 2, isRequired: true },
    ])
    paths.findCoursesByPathIds.mockResolvedValue([
      {
        learningPathId: 'path-1',
        course: publishedCourse,
        position: 1,
        isRequired: true,
      },
      {
        learningPathId: 'path-1',
        course: draftCourse,
        position: 2,
        isRequired: true,
      },
    ])

    service = new LearningPathService(
      paths as unknown as ILearningPathRepository,
    )
  })

  it('doit retourner les parcours avec leurs cours publiés dans l’ordre', async () => {
    const result = await service.list()

    expect(paths.findAll).toHaveBeenCalled()

    expect(result.paths).toHaveLength(1)
    expect(result.paths[0]?.courses).toHaveLength(1)
    expect(result.paths[0]?.courses[0]).toMatchObject({
      id: 'course-1',
      position: 1,
      is_required: true,
    })
  })

  it('doit masquer les cours non publiés dans un parcours public', async () => {
    const result = await service.show('frontend')

    expect(paths.findBySlug).toHaveBeenCalledWith('frontend')
    expect(result.courses.map((course) => course.id)).toEqual(['course-1'])
  })

  it('doit renvoyer une erreur si le parcours est introuvable', async () => {
    paths.findBySlug.mockResolvedValue(null)

    await expect(
      service.show('backend'),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(paths.findCourses).not.toHaveBeenCalled()
  })
})
