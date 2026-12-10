
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseService } from './course.service.js'
import type { ICourseRepository } from './course.repository.js'
import type { IAuthAuditRepository } from '../auth/auth-audit.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'

describe('CourseService - permissions', () => {
  let service: CourseService

  const course = {
    id: 'course-1',
    title: 'Cours de TypeScript',
    description: 'Description du cours',
    status: 'draft',
    creatorId: 'teacher-1',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'course-1',
      title: 'Cours de TypeScript',
    }),
  }

  const module = {
    id: 'module-1',
    title: 'Introduction à TypeScript',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'module-1',
      title: 'Introduction à TypeScript',
    }),
  }

  const lesson = {
    id: 'lesson-1',
    moduleId: 'module-1',
    title: 'Les variables en TypeScript',
    toSafeJSON: vi.fn().mockReturnValue({
      id: 'lesson-1',
      title: 'Les variables en TypeScript',
    }),
  }

  const courses = {
    findById: vi.fn(),
    findCourseByModuleId: vi.fn(),
    list: vi.fn(),
    listManaged: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    publish: vi.fn(),
    archive: vi.fn(),
    delete: vi.fn(),
    syncLearningPaths: vi.fn(),
    createModule: vi.fn(),
    createLesson: vi.fn(),

    findModuleById: vi.fn(),
    updateModule: vi.fn(),
    deleteModule: vi.fn(),
    findLessonById: vi.fn(),
    updateLesson: vi.fn(),
    deleteLesson: vi.fn(),
  }

  const audit = {
    create: vi.fn().mockResolvedValue(undefined),
    listForUser: vi.fn(),
  }

  const enrollments = {
    countByCourse: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()

    course.status = 'draft'

    courses.findById.mockResolvedValue(course)
    courses.findCourseByModuleId.mockResolvedValue(course)

    courses.list.mockResolvedValue({
      rows: [course],
      count: 1,
    })

    courses.listManaged.mockResolvedValue({
      rows: [course],
      count: 1,
    })

    courses.create.mockResolvedValue(course)
    courses.update.mockResolvedValue(course)
    courses.publish.mockResolvedValue(course)
    courses.archive.mockResolvedValue(course)
    courses.delete.mockResolvedValue(true)
    courses.syncLearningPaths.mockResolvedValue(undefined)
    courses.createModule.mockResolvedValue(module)
    courses.createLesson.mockResolvedValue(lesson)

    courses.findModuleById.mockResolvedValue(module)
    courses.updateModule.mockResolvedValue(module)
    courses.deleteModule.mockResolvedValue(true)
    courses.findLessonById.mockResolvedValue(lesson)
    courses.updateLesson.mockResolvedValue(lesson)
    courses.deleteLesson.mockResolvedValue(true)

    enrollments.countByCourse.mockResolvedValue(0)

    service = new CourseService(
      courses as unknown as ICourseRepository,
      audit as unknown as IAuthAuditRepository,
      enrollments as unknown as IEnrollmentRepository,
    )
  })

  // VISIBILITÉ PUBLIQUE DES COURS

  it('doit retourner uniquement les cours publiés dans le catalogue public', async () => {
    const result = await service.listPublic({
      page: 1,
      perPage: 20,
    })

    expect(courses.list).toHaveBeenCalledWith({
      page: 1,
      perPage: 20,
      status: 'published',
    })

    expect(result.courses).toHaveLength(1)
    expect(result.pagination.total).toBe(1)
  })

  it('ne doit pas permettre de contourner le filtre public avec status=draft', async () => {
    await service.listPublic({
      page: 1,
      perPage: 20,
      status: 'draft',
    })

    expect(courses.list).toHaveBeenCalledWith({
      page: 1,
      perPage: 20,
      status: 'published',
    })
  })

  it('ne doit pas permettre de consulter un brouillon publiquement', async () => {
    course.status = 'draft'

    await expect(
      service.showPublic('course-1'),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('ne doit pas permettre de consulter un cours archivé publiquement', async () => {
    course.status = 'archived'

    await expect(
      service.showPublic('course-1'),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('doit permettre de consulter un cours publié publiquement', async () => {
    course.status = 'published'

    const result = await service.showPublic('course-1')

    expect(result).toBeDefined()
    expect(courses.findById).toHaveBeenCalledWith('course-1')
  })

  it('doit renvoyer une erreur si le cours public est introuvable', async () => {
    courses.findById.mockResolvedValue(null)

    await expect(
      service.showPublic('course-inexistant'),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('doit masquer les quiz non publiés dans le détail public', async () => {
    course.status = 'published'

    const publishedQuiz = {
      isPublished: true,
      toSafeJSON: vi.fn().mockReturnValue({ id: 'quiz-published' }),
    }
    const draftQuiz = {
      isPublished: false,
      toSafeJSON: vi.fn().mockReturnValue({ id: 'quiz-draft' }),
    }

    courses.findById.mockResolvedValue({
      ...course,
      modules: [
        {
          ...module,
          lessons: [{ ...lesson, exercises: [], quizzes: [publishedQuiz, draftQuiz] }],
        },
      ],
    })

    const result = await service.showPublic('course-1')

    expect(result.modules[0]?.lessons[0]?.quizzes).toHaveLength(1)
    expect(result.modules[0]?.lessons[0]?.quizzes[0]).toMatchObject({
      id: 'quiz-published',
    })
  })

  it('doit inclure les quiz non publiés dans la gestion du cours', async () => {
    const draftQuiz = {
      isPublished: false,
      toSafeJSON: vi.fn().mockReturnValue({ id: 'quiz-draft' }),
    }

    courses.findById.mockResolvedValue({
      ...course,
      modules: [
        {
          ...module,
          lessons: [{ ...lesson, exercises: [], quizzes: [draftQuiz] }],
        },
      ],
    })

    const result = await service.showManaged('teacher-1', 'teacher', 'course-1')

    expect(result.modules[0]?.lessons[0]?.quizzes).toHaveLength(1)
  })

  // GESTION DES COURS

  it('doit retourner uniquement les cours de l’enseignant connecté', async () => {
    await service.listManaged(
      'teacher-1',
      'teacher',
      {
        page: 1,
        perPage: 20,
      },
    )

    expect(courses.listManaged).toHaveBeenCalledWith({
      page: 1,
      perPage: 20,
      creatorId: 'teacher-1',
    })
  })

  it('doit permettre à un administrateur de consulter tous les cours', async () => {
    await service.listManaged(
      'admin-1',
      'admin',
      {
        page: 1,
        perPage: 20,
      },
    )

    expect(courses.listManaged).toHaveBeenCalledWith({
      page: 1,
      perPage: 20,
    })
  })

  it('doit conserver les filtres lors de la consultation des cours gérés', async () => {
    await service.listManaged(
      'teacher-1',
      'teacher',
      {
        page: 2,
        perPage: 10,
        search: 'TypeScript',
        status: 'draft',
        level: 'beginner',
      },
    )

    expect(courses.listManaged).toHaveBeenCalledWith({
      page: 2,
      perPage: 10,
      search: 'TypeScript',
      status: 'draft',
      level: 'beginner',
      creatorId: 'teacher-1',
    })
  })

  it('doit permettre à un enseignant de consulter son propre cours', async () => {
    const result = await service.showManaged(
      'teacher-1',
      'teacher',
      'course-1',
    )

    expect(result).toBeDefined()
    expect(courses.findById).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser à un enseignant de consulter le cours d’un autre enseignant', async () => {
    await expect(
      service.showManaged(
        'teacher-2',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('doit permettre à un administrateur de consulter le cours d’un autre enseignant', async () => {
    const result = await service.showManaged(
      'admin-1',
      'admin',
      'course-1',
    )

    expect(result).toBeDefined()
    expect(courses.findById).toHaveBeenCalledWith('course-1')
  })

  it('doit renvoyer une erreur si le cours géré est introuvable', async () => {
    courses.findById.mockResolvedValue(null)

    await expect(
      service.showManaged(
        'teacher-1',
        'teacher',
        'course-inexistant',
      ),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  // MODIFICATION

  it('doit permettre à un enseignant de modifier son propre cours', async () => {
    const result = await service.update(
      'teacher-1',
      'teacher',
      'course-1',
      { title: 'Nouveau titre' },
    )

    expect(result).toEqual({
      id: 'course-1',
      title: 'Cours de TypeScript',
    })

    expect(courses.update).toHaveBeenCalledWith(
      'course-1',
      { title: 'Nouveau titre' },
    )
  })

  it('doit refuser à un autre enseignant de modifier le cours', async () => {
    await expect(
      service.update(
        'teacher-2',
        'teacher',
        'course-1',
        { title: 'Titre interdit' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.update).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur de modifier le cours', async () => {
    const result = await service.update(
      'admin-1',
      'admin',
      'course-1',
      { title: 'Titre administrateur' },
    )

    expect(result).toEqual({
      id: 'course-1',
      title: 'Cours de TypeScript',
    })

    expect(courses.update).toHaveBeenCalledWith(
      'course-1',
      { title: 'Titre administrateur' },
    )
  })

  // PUBLICATION

  it('doit permettre à un enseignant de publier son propre cours', async () => {
    const result = await service.publish(
      'teacher-1',
      'teacher',
      'course-1',
    )

    expect(result).toEqual({
      id: 'course-1',
      title: 'Cours de TypeScript',
    })

    expect(courses.publish).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser à un autre enseignant de publier le cours', async () => {
    await expect(
      service.publish('teacher-2', 'teacher', 'course-1'),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.publish).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur de publier le cours', async () => {
    await service.publish('admin-1', 'admin', 'course-1')

    expect(courses.publish).toHaveBeenCalledWith('course-1')
  })

  // SUPPRESSION

  it('doit permettre à un enseignant de supprimer son brouillon sans inscription', async () => {
    const result = await service.remove(
      'teacher-1',
      'teacher',
      'course-1',
    )

    expect(result).toEqual({
      message: 'Cours supprimé.',
    })

    expect(enrollments.countByCourse).toHaveBeenCalledWith('course-1')
    expect(courses.delete).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser à un autre enseignant de supprimer le cours', async () => {
    await expect(
      service.remove(
        'teacher-2',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(enrollments.countByCourse).not.toHaveBeenCalled()
    expect(courses.delete).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur de supprimer un brouillon sans inscription', async () => {
    const result = await service.remove(
      'admin-1',
      'admin',
      'course-1',
    )

    expect(result).toEqual({
      message: 'Cours supprimé.',
    })

    expect(courses.delete).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser de supprimer un brouillon qui possède des apprenants inscrits', async () => {
    enrollments.countByCourse.mockResolvedValue(2)

    await expect(
      service.remove(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(enrollments.countByCourse).toHaveBeenCalledWith('course-1')
    expect(courses.delete).not.toHaveBeenCalled()
  })

  it('doit refuser à un administrateur de supprimer un brouillon qui possède des apprenants inscrits', async () => {
    enrollments.countByCourse.mockResolvedValue(1)

    await expect(
      service.remove(
        'admin-1',
        'admin',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(courses.delete).not.toHaveBeenCalled()
  })

  it('doit refuser de supprimer un cours publié', async () => {
    course.status = 'published'

    await expect(
      service.remove(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(enrollments.countByCourse).not.toHaveBeenCalled()
    expect(courses.delete).not.toHaveBeenCalled()
  })

  it('doit refuser de supprimer un cours archivé', async () => {
    course.status = 'archived'

    await expect(
      service.remove(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(enrollments.countByCourse).not.toHaveBeenCalled()
    expect(courses.delete).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le cours à supprimer est introuvable', async () => {
    courses.findById.mockResolvedValue(null)

    await expect(
      service.remove(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(enrollments.countByCourse).not.toHaveBeenCalled()
    expect(courses.delete).not.toHaveBeenCalled()
  })

  // AJOUT DE MODULES

  it('doit permettre à un enseignant d’ajouter un module à son propre cours', async () => {
    const result = await service.addModule(
      'teacher-1',
      'teacher',
      'course-1',
      'Introduction à TypeScript',
    )

    expect(result).toEqual({
      id: 'module-1',
      title: 'Introduction à TypeScript',
    })

    expect(courses.createModule).toHaveBeenCalledWith(
      'course-1',
      'Introduction à TypeScript',
      null,
      0,
    )
  })

  it('doit refuser à un autre enseignant d’ajouter un module au cours', async () => {
    await expect(
      service.addModule(
        'teacher-2',
        'teacher',
        'course-1',
        'Module interdit',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.createModule).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur d’ajouter un module', async () => {
    const result = await service.addModule(
      'admin-1',
      'admin',
      'course-1',
      'Module administrateur',
    )

    expect(result).toEqual({
      id: 'module-1',
      title: 'Introduction à TypeScript',
    })

    expect(courses.createModule).toHaveBeenCalledWith(
      'course-1',
      'Module administrateur',
      null,
      0,
    )
  })

  // AJOUT DE LEÇONS

  it('doit permettre à un enseignant d’ajouter une leçon à son propre cours', async () => {
    const result = await service.addLesson(
      'teacher-1',
      'teacher',
      'module-1',
      'Les variables en TypeScript',
    )

    expect(result).toEqual({
      id: 'lesson-1',
      title: 'Les variables en TypeScript',
    })

    expect(courses.findCourseByModuleId).toHaveBeenCalledWith(
      'module-1',
    )

    expect(courses.createLesson).toHaveBeenCalledWith(
      'module-1',
      'Les variables en TypeScript',
      null,
      undefined,
    )
  })

  it('doit refuser à un autre enseignant d’ajouter une leçon au cours', async () => {
    await expect(
      service.addLesson(
        'teacher-2',
        'teacher',
        'module-1',
        'Leçon interdite',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.findCourseByModuleId).toHaveBeenCalledWith(
      'module-1',
    )

    expect(courses.createLesson).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur d’ajouter une leçon', async () => {
    const result = await service.addLesson(
      'admin-1',
      'admin',
      'module-1',
      'Leçon administrateur',
    )

    expect(result).toEqual({
      id: 'lesson-1',
      title: 'Les variables en TypeScript',
    })

    expect(courses.createLesson).toHaveBeenCalledWith(
      'module-1',
      'Leçon administrateur',
      null,
      undefined,
    )
  })

  // ARCHIVAGE

  it('doit permettre à un enseignant d’archiver son propre cours', async () => {
    const result = await service.archive(
      'teacher-1',
      'teacher',
      'course-1',
    )

    expect(result).toEqual({
      id: 'course-1',
      title: 'Cours de TypeScript',
    })

    expect(courses.archive).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser à un autre enseignant d’archiver le cours', async () => {
    await expect(
      service.archive(
        'teacher-2',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.archive).not.toHaveBeenCalled()
  })

  it('doit permettre à un administrateur d’archiver le cours', async () => {
    await service.archive(
      'admin-1',
      'admin',
      'course-1',
    )

    expect(courses.archive).toHaveBeenCalledWith('course-1')
  })

  it('doit refuser d’archiver un cours déjà archivé', async () => {
    course.status = 'archived'

    await expect(
      service.archive(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(courses.archive).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le cours à archiver est introuvable', async () => {
    courses.findById.mockResolvedValue(null)

    await expect(
      service.archive(
        'teacher-1',
        'teacher',
        'course-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(courses.archive).not.toHaveBeenCalled()
  })

  // MODIFICATION DES MODULES

  it('doit permettre à un enseignant de modifier son propre module', async () => {
    const result = await service.updateModule(
      'teacher-1',
      'teacher',
      'module-1',
      { title: 'Nouveau module' },
    )

    expect(result).toEqual({
      id: 'module-1',
      title: 'Introduction à TypeScript',
    })

    expect(courses.updateModule).toHaveBeenCalledWith(
      'module-1',
      { title: 'Nouveau module' },
    )
  })

  it('doit refuser à un autre enseignant de modifier le module', async () => {
    await expect(
      service.updateModule(
        'teacher-2',
        'teacher',
        'module-1',
        { title: 'Modification interdite' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.updateModule).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le module à modifier est introuvable', async () => {
    courses.findModuleById.mockResolvedValue(null)

    await expect(
      service.updateModule(
        'teacher-1',
        'teacher',
        'module-1',
        { title: 'Nouveau module' },
      ),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(courses.updateModule).not.toHaveBeenCalled()
  })

  // SUPPRESSION DES MODULES

  it('doit permettre à un enseignant de supprimer un module vide', async () => {
    const result = await service.deleteModule(
      'teacher-1',
      'teacher',
      'module-1',
    )

    expect(result).toEqual({
      message: 'Module supprimé.',
    })

    expect(courses.deleteModule).toHaveBeenCalledWith('module-1')
  })

  it('doit refuser la suppression d’un module contenant des leçons', async () => {
    courses.deleteModule.mockResolvedValue(false)

    await expect(
      service.deleteModule(
        'teacher-1',
        'teacher',
        'module-1',
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    await expect(
      service.deleteModule(
        'teacher-1',
        'teacher',
        'module-1',
      ),
    ).rejects.toMatchObject({
      code: 'MODULE_NOT_EMPTY',
    })
  })

  it('doit refuser à un autre enseignant de supprimer le module', async () => {
    await expect(
      service.deleteModule(
        'teacher-2',
        'teacher',
        'module-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.deleteModule).not.toHaveBeenCalled()
  })

  // MODIFICATION DES LEÇONS

  it('doit permettre à un enseignant de modifier sa propre leçon', async () => {
    const result = await service.updateLesson(
      'teacher-1',
      'teacher',
      'lesson-1',
      { title: 'Nouvelle leçon' },
    )

    expect(result).toEqual({
      id: 'lesson-1',
      title: 'Les variables en TypeScript',
    })

    expect(courses.updateLesson).toHaveBeenCalledWith(
      'lesson-1',
      { title: 'Nouvelle leçon' },
    )
  })

  it('doit refuser à un autre enseignant de modifier la leçon', async () => {
    await expect(
      service.updateLesson(
        'teacher-2',
        'teacher',
        'lesson-1',
        { title: 'Modification interdite' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.updateLesson).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si la leçon à modifier est introuvable', async () => {
    courses.findLessonById.mockResolvedValue(null)

    await expect(
      service.updateLesson(
        'teacher-1',
        'teacher',
        'lesson-1',
        { title: 'Nouvelle leçon' },
      ),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(courses.updateLesson).not.toHaveBeenCalled()
  })

  // SUPPRESSION DES LEÇONS

  it('doit permettre à un enseignant de supprimer sa propre leçon', async () => {
    const result = await service.deleteLesson(
      'teacher-1',
      'teacher',
      'lesson-1',
    )

    expect(result).toEqual({
      message: 'Leçon supprimée.',
    })

    expect(courses.deleteLesson).toHaveBeenCalledWith('lesson-1')
  })

  it('doit refuser à un autre enseignant de supprimer la leçon', async () => {
    await expect(
      service.deleteLesson(
        'teacher-2',
        'teacher',
        'lesson-1',
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(courses.deleteLesson).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si la leçon à supprimer est introuvable', async () => {
    courses.findLessonById.mockResolvedValue(null)

    await expect(
      service.deleteLesson(
        'teacher-1',
        'teacher',
        'lesson-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(courses.deleteLesson).not.toHaveBeenCalled()
  })

  // RATTACHEMENT AUTOMATIQUE AU PARCOURS

  it('doit rattacher une formation frontend à son parcours à la création', async () => {
    courses.create.mockResolvedValueOnce({
      id: 'course-new',
      title: 'Introduction à React',
      description: null,
      technologies: ['React', 'TypeScript'],
      skills: null,
      objectives: null,
      prerequisites: null,
      status: 'draft',
      creatorId: 'teacher-1',
      toSafeJSON: vi.fn().mockReturnValue({ id: 'course-new' }),
    })

    const result = await service.create('teacher-1', {
      title: 'Introduction à React',
    })

    expect(result).toEqual({ id: 'course-new' })
    expect(courses.syncLearningPaths).toHaveBeenCalledWith(
      'course-new',
      ['frontend', 'fullstack'],
    )
  })

  it('doit rattacher une formation backend au parcours backend et fullstack', async () => {
    courses.create.mockResolvedValueOnce({
      id: 'course-new',
      title: 'API REST avec Express',
      description: null,
      technologies: ['Node.js', 'Express', 'SQL'],
      skills: null,
      objectives: null,
      prerequisites: null,
      status: 'draft',
      creatorId: 'teacher-1',
      toSafeJSON: vi.fn().mockReturnValue({ id: 'course-new' }),
    })

    await service.create('teacher-1', {
      title: 'API REST avec Express',
    })

    expect(courses.syncLearningPaths).toHaveBeenCalledWith(
      'course-new',
      ['backend', 'fullstack'],
    )
  })

  it('doit reclasser le parcours lors de la modification du cours', async () => {
    courses.update.mockResolvedValueOnce({
      id: 'course-1',
      title: 'Développement Full Stack avec React et Node.js',
      description: null,
      technologies: ['React', 'Node.js'],
      skills: null,
      objectives: null,
      prerequisites: null,
      status: 'draft',
      creatorId: 'teacher-1',
      toSafeJSON: vi.fn().mockReturnValue({ id: 'course-1' }),
    })

    await service.update('teacher-1', 'teacher', 'course-1', {
      title: 'Développement Full Stack avec React et Node.js',
    })

    expect(courses.syncLearningPaths).toHaveBeenCalledWith(
      'course-1',
      ['frontend', 'fullstack', 'backend'],
    )
  })
})
