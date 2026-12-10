
import express from 'express'
import type { RequestHandler } from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockAuthenticate, serviceMocks } = vi.hoisted(() => ({
  mockAuthenticate: vi.fn(),
  serviceMocks: {
    enroll: vi.fn(),
    enrollByStaff: vi.fn(),
    getCourseEnrollments: vi.fn(),
  },
}))

vi.mock('../../middlewares/authenticate.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../middlewares/authenticate.js')>()

  return {
    ...actual,
    authenticate: mockAuthenticate,
  }
})

vi.mock('../enrollments/enrollment.service.js', () => ({
  EnrollmentService: vi.fn(function EnrollmentServiceMock() {
    return serviceMocks
  }),
}))

import { coursesRouter } from '../courses/course.routes.js'
import { errorHandler } from '../../middlewares/error-handler.js'

const USER_ID = '11111111-1111-4111-8111-111111111111'
const COURSE_ID = '22222222-2222-4222-8222-222222222222'
const LEARNER_ID = '33333333-3333-4333-8333-333333333333'

const app = express()

app.use(express.json())
app.use('/api/courses', coursesRouter)
app.use(errorHandler)

describe('Course enrollment routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockAuthenticate.mockImplementation(((request, _response, next) => {
      const authorization = request.header('authorization')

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

    serviceMocks.enroll.mockResolvedValue({
      id: 'enrollment-1',
      courseId: COURSE_ID,
      learnerId: USER_ID,
    })

    serviceMocks.enrollByStaff.mockResolvedValue({
      id: 'enrollment-2',
      courseId: COURSE_ID,
      learnerId: LEARNER_ID,
    })

    serviceMocks.getCourseEnrollments.mockResolvedValue([])
  })

  describe('POST /api/courses/:courseId/enroll', () => {
    it('refuse une requête sans authentification', async () => {
      await request(app)
        .post(`/api/courses/${COURSE_ID}/enroll`)
        .expect(401)

      expect(serviceMocks.enroll).not.toHaveBeenCalled()
    })

    it('refuse l’inscription autonome par un enseignant', async () => {
      await request(app)
        .post(`/api/courses/${COURSE_ID}/enroll`)
        .set('Authorization', 'Bearer teacher')
        .expect(403)

      expect(serviceMocks.enroll).not.toHaveBeenCalled()
    })

    it('permet à un apprenant de s’inscrire à un cours', async () => {
      await request(app)
        .post(`/api/courses/${COURSE_ID}/enroll`)
        .set('Authorization', 'Bearer learner')
        .expect(201)

      expect(serviceMocks.enroll).toHaveBeenCalledWith(
        COURSE_ID,
        USER_ID,
      )
    })
  })

  describe('POST /api/courses/:courseId/enrollments', () => {
    it('permet à un enseignant d’inscrire un apprenant', async () => {
      await request(app)
        .post(`/api/courses/${COURSE_ID}/enrollments`)
        .set('Authorization', 'Bearer teacher')
        .send({ learnerId: LEARNER_ID })
        .expect(201)

      expect(serviceMocks.enrollByStaff).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        COURSE_ID,
        LEARNER_ID,
      )
    })

    it('refuse l’accès à un apprenant', async () => {
      await request(app)
        .post(`/api/courses/${COURSE_ID}/enrollments`)
        .set('Authorization', 'Bearer learner')
        .send({ learnerId: LEARNER_ID })
        .expect(403)

      expect(serviceMocks.enrollByStaff).not.toHaveBeenCalled()
    })

    it('refuse un learnerId invalide', async () => {
      const response = await request(app)
        .post(`/api/courses/${COURSE_ID}/enrollments`)
        .set('Authorization', 'Bearer teacher')
        .send({ learnerId: 'invalid-id' })
        .expect(400)

      expect(response.body.error.code).toBe('VALIDATION_ERROR')
      expect(serviceMocks.enrollByStaff).not.toHaveBeenCalled()
    })
  })


  describe('GET /api/courses/:courseId/enrollments', () => {
    it('permet à un enseignant de consulter les inscriptions avec la pagination par défaut', async () => {
      await request(app)
        .get(`/api/courses/${COURSE_ID}/enrollments`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.getCourseEnrollments).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        COURSE_ID,
        1,
        20,
        undefined,
        undefined,
      )
    })

    it('transmet la pagination, la recherche et le filtre de progression', async () => {
      await request(app)
        .get(
          `/api/courses/${COURSE_ID}/enrollments?page=2&per_page=10&search=Alpha&progress=completed`,
        )
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.getCourseEnrollments).toHaveBeenCalledWith(
        USER_ID,
        'teacher',
        COURSE_ID,
        2,
        10,
        'Alpha',
        'completed',
      )
    })

    it('refuse une valeur invalide pour le filtre de progression', async () => {
      const response = await request(app)
        .get(
          `/api/courses/${COURSE_ID}/enrollments?progress=invalid`,
        )
        .set('Authorization', 'Bearer teacher')
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error.code).toBe('VALIDATION_ERROR')

      expect(serviceMocks.getCourseEnrollments).not.toHaveBeenCalled()
    })

    it('refuse l’accès à un apprenant', async () => {
      await request(app)
        .get(`/api/courses/${COURSE_ID}/enrollments`)
        .set('Authorization', 'Bearer learner')
        .expect(403)

      expect(serviceMocks.getCourseEnrollments).not.toHaveBeenCalled()
    })
  })

})
