import express from 'express'
import type { RequestHandler } from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockAuthenticate, serviceMocks } = vi.hoisted(() => ({
  mockAuthenticate: vi.fn(),
  serviceMocks: {
    listPublic: vi.fn(),
    showPublic: vi.fn(),
    listManaged: vi.fn(),
    showManaged: vi.fn(),
    enroll: vi.fn(),
    enrollByStaff: vi.fn(),
    getCourseEnrollments: vi.fn(),
  },
}))

// On simule l'authentification, mais on conserve le vrai middleware authorize.
vi.mock('../../middlewares/authenticate.js', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../middlewares/authenticate.js')
    >()

  return {
    ...actual,
    authenticate: mockAuthenticate,
  }
})

// On remplace le service des cours pour isoler les tests HTTP.
vi.mock('./course.service.js', () => ({
  CourseService: vi.fn(function CourseServiceMock() {
    return serviceMocks
  }),
}))

vi.mock('../enrollments/enrollment.service.js', () => ({
  EnrollmentService: vi.fn(function EnrollmentServiceMock() {
    return serviceMocks
  }),
}))

import { coursesRouter } from './course.routes.js'
import { errorHandler } from '../../middlewares/error-handler.js'

const USER_ID = '11111111-1111-4111-8111-111111111111'
const COURSE_ID = '22222222-2222-4222-8222-222222222222'

const app = express()

app.use(express.json())
app.use('/api/courses', coursesRouter)
app.use(errorHandler)

describe('Course visibility routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockAuthenticate.mockImplementation(((
      request,
      _response,
      next,
    ) => {
      const authorization = request.header('authorization')

      // Sans jeton, authorize recevra une requête non authentifiée.
      if (!authorization?.startsWith('Bearer ')) {
        return next()
      }

      const role = authorization.slice(7)

      if (!['admin', 'teacher', 'learner'].includes(role)) {
        return next()
      }

      request.auth = {
        userId: USER_ID,
        email: 'test@example.com',
        role: role as 'admin' | 'teacher' | 'learner',
        sessionId: 'test-session',
        emailVerifiedAt: new Date(),
      }

      next()
    }) satisfies RequestHandler)

    serviceMocks.listPublic.mockResolvedValue({
      courses: [],
      pagination: {
        page: 1,
        per_page: 20,
        total: 0,
        total_pages: 0,
      },
    })

    serviceMocks.showPublic.mockResolvedValue({
      id: COURSE_ID,
      title: 'Cours publié',
      status: 'published',
    })

    serviceMocks.listManaged.mockResolvedValue({
      courses: [],
      pagination: {
        page: 1,
        per_page: 20,
        total: 0,
        total_pages: 0,
      },
    })

    serviceMocks.showManaged.mockResolvedValue({
      id: COURSE_ID,
      title: 'Cours en gestion',
      status: 'draft',
    })
  })

  describe('GET /api/courses', () => {
    it('permet de consulter le catalogue sans authentification', async () => {
      await request(app)
        .get('/api/courses')
        .expect(200)

      expect(serviceMocks.listPublic).toHaveBeenCalledWith({
        page: 1,
        perPage: 20,
        search: undefined,
        status: undefined,
        level: undefined,
      })

      expect(serviceMocks.listManaged).not.toHaveBeenCalled()
    })

    it('utilise la méthode publique même si un statut est demandé', async () => {
      await request(app)
        .get('/api/courses?status=draft')
        .expect(200)

      expect(serviceMocks.listPublic).toHaveBeenCalledWith({
        page: 1,
        perPage: 20,
        search: undefined,
        status: 'draft',
        level: undefined,
      })
    })
  })

  describe('GET /api/courses/:id', () => {
    it('permet de consulter le détail public sans authentification', async () => {
      await request(app)
        .get(`/api/courses/${COURSE_ID}`)
        .expect(200)

      expect(serviceMocks.showPublic).toHaveBeenCalledWith(COURSE_ID)
      expect(serviceMocks.showManaged).not.toHaveBeenCalled()
    })
  })

  describe('GET /api/courses/manage', () => {
    it('refuse l’accès sans authentification', async () => {
      await request(app)
        .get('/api/courses/manage')
        .expect(401)

      expect(serviceMocks.listManaged).not.toHaveBeenCalled()
    })

    it('refuse l’accès à un apprenant', async () => {
      await request(app)
        .get('/api/courses/manage')
        .set('Authorization', 'Bearer learner')
        .expect(403)

      expect(serviceMocks.listManaged).not.toHaveBeenCalled()
    })

    it('permet à un enseignant d’accéder à la gestion', async () => {
      await request(app)
        .get('/api/courses/manage')
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.listManaged).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        {
          page: 1,
          perPage: 20,
          search: undefined,
          status: undefined,
          level: undefined,
        },
      )
    })

    it('permet à un administrateur d’accéder à la gestion', async () => {
      await request(app)
        .get('/api/courses/manage')
        .set('Authorization', 'Bearer admin')
        .expect(200)

      expect(serviceMocks.listManaged).toHaveBeenCalledWith(
        USER_ID,
        'admin',
        {
          page: 1,
          perPage: 20,
          search: undefined,
          status: undefined,
          level: undefined,
        },
      )
    })

    it('transmet les filtres de recherche et de statut', async () => {
      await request(app)
        .get('/api/courses/manage?page=2&per_page=10&search=JavaScript&status=draft')
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.listManaged).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        {
          page: 2,
          perPage: 10,
          search: 'JavaScript',
          status: 'draft',
          level: undefined,
        },
      )
    })
  })

  describe('GET /api/courses/manage/:id', () => {
    it('refuse l’accès sans authentification', async () => {
      await request(app)
        .get(`/api/courses/manage/${COURSE_ID}`)
        .expect(401)

      expect(serviceMocks.showManaged).not.toHaveBeenCalled()
    })

    it('refuse l’accès à un apprenant', async () => {
      await request(app)
        .get(`/api/courses/manage/${COURSE_ID}`)
        .set('Authorization', 'Bearer learner')
        .expect(403)

      expect(serviceMocks.showManaged).not.toHaveBeenCalled()
    })

    it('permet à un enseignant de consulter un cours dans la gestion', async () => {
      await request(app)
        .get(`/api/courses/manage/${COURSE_ID}`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.showManaged).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        COURSE_ID,
      )
    })

    it('permet à un administrateur de consulter un cours dans la gestion', async () => {
      await request(app)
        .get(`/api/courses/manage/${COURSE_ID}`)
        .set('Authorization', 'Bearer admin')
        .expect(200)

      expect(serviceMocks.showManaged).toHaveBeenCalledWith(
        USER_ID,
        'admin',
        COURSE_ID,
      )
    })
  })
})
