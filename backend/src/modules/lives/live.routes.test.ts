
import express from 'express'
import type { RequestHandler } from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  mockAuthenticate,
  serviceMocks,
} = vi.hoisted(() => ({
  mockAuthenticate: vi.fn(),
  serviceMocks: {
    create: vi.fn(),
    start: vi.fn(),
    joinPublic: vi.fn(),
    joinAsLearner: vi.fn(),
    createParticipantToken: vi.fn(),
    listTeacherLives: vi.fn(),
    listLearnerLives: vi.fn(),
    getPublicLive: vi.fn(),
    end: vi.fn(),
    getParticipantStatus: vi.fn(),
    issueWaitingRoomTicket: vi.fn(),
    createTeacherToken: vi.fn(),
    listWaitingParticipants: vi.fn(),
    admitParticipant: vi.fn(),
    rejectParticipant: vi.fn(),
  },
}))

vi.mock('../../middlewares/authenticate.js', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../middlewares/authenticate.js')
    >()

  return {
    ...actual,
    authenticate: mockAuthenticate,
  }
  describe('POST /api/lives/:liveId/end', () => {
    it('refuse la fin sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/end`)
        .expect(401)

      expect(serviceMocks.end).not.toHaveBeenCalled()
    })

    it('termine le Live pour son enseignant propriétaire', async () => {
      const response = await request(app)
        .post(`/api/lives/${LIVE_ID}/end`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.end).toHaveBeenCalledWith(LIVE_ID, {
        id: USER_ID,
        role: 'teacher',
      })
      expect(response.body.data.status).toBe('ended')
    })
  })

  describe('GET /api/lives', () => {
    it('refuse la liste sans authentification', async () => {
      await request(app).get('/api/lives').expect(401)

      expect(serviceMocks.listTeacherLives).not.toHaveBeenCalled()
    })

    it('refuse la liste à un apprenant', async () => {
      await request(app)
        .get('/api/lives')
        .set('Authorization', 'Bearer learner')
        .expect(403)
    })

    it('liste les Lives de l’enseignant', async () => {
      const response = await request(app)
        .get('/api/lives')
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.listTeacherLives).toHaveBeenCalledWith({
        id: USER_ID,
        role: 'teacher',
      })
      expect(response.body.data).toHaveLength(1)
    })
  })

  describe('GET /api/lives/learner', () => {
    it('refuse la liste à un enseignant', async () => {
      await request(app)
        .get('/api/lives/learner')
        .set('Authorization', 'Bearer teacher')
        .expect(403)
    })

    it('liste les Lives des cours de l’apprenant', async () => {
      const response = await request(app)
        .get('/api/lives/learner')
        .set('Authorization', 'Bearer learner')
        .expect(200)

      expect(serviceMocks.listLearnerLives).toHaveBeenCalledWith({
        id: USER_ID,
        role: 'learner',
      })
      expect(response.body.data).toHaveLength(1)
    })
  })

  describe('GET /api/lives/public/:slug', () => {
    it('retourne les informations publiques sans authentification', async () => {
      const response = await request(app)
        .get('/api/lives/public/test-live')
        .expect(200)

      expect(serviceMocks.getPublicLive).toHaveBeenCalledWith(
        'test-live',
      )
      expect(response.body.data.slug).toBe('test-live')
    })
  })

  describe('GET /api/lives/public/participants/:participantId/status', () => {
    it('retourne le statut public du participant', async () => {
      const response = await request(app)
        .get(
          `/api/lives/public/participants/${PARTICIPANT_ID}/status`,
        )
        .expect(200)

      expect(
        serviceMocks.getParticipantStatus,
      ).toHaveBeenCalledWith(PARTICIPANT_ID)
      expect(response.body.data.live_status).toBe('live')
      expect(response.body.data.access_mode).toBe(
        'public_waiting_room',
      )
    })
  })

  describe('POST /api/lives/public/participants/:participantId/ticket', () => {
    it('délivre un ticket après admission', async () => {
      const response = await request(app)
        .post(
          `/api/lives/public/participants/${PARTICIPANT_ID}/ticket`,
        )
        .expect(200)

      expect(
        serviceMocks.issueWaitingRoomTicket,
      ).toHaveBeenCalledWith(PARTICIPANT_ID)
      expect(response.body.data.ticket).toBe(
        'waiting-room-ticket',
      )
    })
  })

  describe('POST /api/lives/:liveId/teacher-token', () => {
    it('refuse la génération sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/teacher-token`)
        .expect(401)

      expect(serviceMocks.createTeacherToken).not.toHaveBeenCalled()
    })

    it('génère un JWT LiveKit pour l’enseignant', async () => {
      const response = await request(app)
        .post(`/api/lives/${LIVE_ID}/teacher-token`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.createTeacherToken).toHaveBeenCalledWith(
        LIVE_ID,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )
      expect(response.body.data.token).toBe('teacher-livekit-jwt')
    })
  })
})

vi.mock('./live.service.js', () => ({
  LiveService: vi.fn(function LiveServiceMock() {
    return serviceMocks
  }),
}))

import { livesRouter } from './live.routes.js'
import { errorHandler } from '../../middlewares/error-handler.js'

const USER_ID = '11111111-1111-4111-8111-111111111111'
const LIVE_ID = '22222222-2222-4222-8222-222222222222'
const PARTICIPANT_ID = '33333333-3333-4333-8333-333333333333'
const COURSE_ID = '44444444-4444-4444-8444-444444444444'

const SAFE_PARTICIPANT = {
  id: PARTICIPANT_ID,
  live_id: LIVE_ID,
  user_id: null,
  guest_name: 'Invité Test',
  guest_email: 'invite@example.com',
  status: 'waiting',
}

const participantMock = {
  toSafeJSON: vi.fn(() => SAFE_PARTICIPANT),
}

const liveMock = {
  toSafeJSON: vi.fn(() => ({
    id: LIVE_ID,
    title: 'Live de test',
    course_id: COURSE_ID,
    teacher_id: USER_ID,
    access_mode: 'public',
    status: 'scheduled',
    slug: 'test-live',
  })),
}

const app = express()

app.use(express.json())
app.use('/api/lives', livesRouter)
app.use(errorHandler)

describe('Live routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockAuthenticate.mockImplementation(((
      request,
      _response,
      next,
    ) => {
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

    serviceMocks.create.mockResolvedValue(liveMock)
    serviceMocks.start.mockResolvedValue(liveMock)

    serviceMocks.joinPublic.mockResolvedValue({
      participant: participantMock,
      ticket: 'temporary-ticket',
    })

    serviceMocks.joinAsLearner.mockResolvedValue({
      participant: participantMock,
      ticket: 'learner-ticket',
    })

    serviceMocks.createParticipantToken.mockResolvedValue({
      token: 'fake-livekit-jwt',
      serverUrl: 'ws://127.0.0.1:7880',
      roomName: `live-${LIVE_ID}`,
    })

    serviceMocks.listTeacherLives.mockResolvedValue([liveMock])
    serviceMocks.listLearnerLives.mockResolvedValue([liveMock])
    serviceMocks.getPublicLive.mockResolvedValue(liveMock)
    serviceMocks.end.mockResolvedValue({
      ...liveMock,
      toSafeJSON: vi.fn(() => ({
        ...liveMock.toSafeJSON(),
        status: 'ended',
      })),
    })
    serviceMocks.getParticipantStatus.mockResolvedValue({
      participant: participantMock,
      live: {
        status: 'live',
        title: 'Live de test',
        accessMode: 'public_waiting_room',
      },
    })
    serviceMocks.issueWaitingRoomTicket.mockResolvedValue({
      participant: participantMock,
      ticket: 'waiting-room-ticket',
    })
    serviceMocks.createTeacherToken.mockResolvedValue({
      token: 'teacher-livekit-jwt',
      serverUrl: 'ws://127.0.0.1:7880',
      roomName: `live-${LIVE_ID}`,
    })

    serviceMocks.listWaitingParticipants.mockResolvedValue([
      participantMock,
    ])

    serviceMocks.admitParticipant.mockResolvedValue({
      participant: participantMock,
      ticket: 'admission-ticket',
    })

    serviceMocks.rejectParticipant.mockResolvedValue(
      participantMock,
    )
  })

  describe('POST /api/lives/public/:slug/join', () => {
    it('permet à un invité de rejoindre sans authentification', async () => {
      const response = await request(app)
        .post('/api/lives/public/test-live/join')
        .send({
          name: 'Invité Test',
          email: 'invite@example.com',
        })
        .expect(201)

      expect(serviceMocks.joinPublic).toHaveBeenCalledWith(
        'test-live',
        {
          name: 'Invité Test',
          email: 'invite@example.com',
        },
      )

      expect(response.body.data.ticket).toBe('temporary-ticket')
      expect(response.body.data.participant).toEqual(
        SAFE_PARTICIPANT,
      )
    })

    it('refuse les données invalides', async () => {
      await request(app)
        .post('/api/lives/public/test-live/join')
        .send({
          name: 'A',
          email: 'adresse-invalide',
        })
        .expect(400)

      expect(serviceMocks.joinPublic).not.toHaveBeenCalled()
    })

    it('ne retourne pas les données internes du ticket', async () => {
      const response = await request(app)
        .post('/api/lives/public/test-live/join')
        .send({
          name: 'Invité Test',
          email: 'invite@example.com',
        })
        .expect(201)

      const participant = response.body.data.participant

      expect(participant).not.toHaveProperty('ticketHash')
      expect(participant).not.toHaveProperty('ticketExpiresAt')
      expect(participant).not.toHaveProperty('ticketUsedAt')
      expect(participant).not.toHaveProperty('ticket_hash')
    })
  })

  describe('POST /api/lives', () => {
    const payload = {
      title: 'Live de test',
      courseId: COURSE_ID,
      accessMode: 'public',
      scheduledAt: '2027-01-15T10:00:00.000Z',
      duration: 60,
    }

    it('refuse la création sans authentification', async () => {
      await request(app)
        .post('/api/lives')
        .send(payload)
        .expect(401)

      expect(serviceMocks.create).not.toHaveBeenCalled()
    })

    it('refuse la création par un apprenant', async () => {
      await request(app)
        .post('/api/lives')
        .set('Authorization', 'Bearer learner')
        .send(payload)
        .expect(403)

      expect(serviceMocks.create).not.toHaveBeenCalled()
    })

    it('permet à un enseignant de créer un Live', async () => {
      const response = await request(app)
        .post('/api/lives')
        .set('Authorization', 'Bearer teacher')
        .send(payload)
        .expect(201)

      expect(serviceMocks.create).toHaveBeenCalledWith(
        payload,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )

      expect(response.body.data).toEqual(liveMock.toSafeJSON())
    })

    it('refuse un mode d’accès invalide', async () => {
      await request(app)
        .post('/api/lives')
        .set('Authorization', 'Bearer teacher')
        .send({
          ...payload,
          accessMode: 'private',
        })
        .expect(400)

      expect(serviceMocks.create).not.toHaveBeenCalled()
    })

    it('refuse un live sans date ou durée de programmation', async () => {
      await request(app)
        .post('/api/lives')
        .set('Authorization', 'Bearer teacher')
        .send({
          title: payload.title,
          courseId: payload.courseId,
          accessMode: payload.accessMode,
        })
        .expect(400)

      expect(serviceMocks.create).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/lives/participant/token', () => {
    it('permet à un invité de demander un JWT sans authentification', async () => {
      const response = await request(app)
        .post('/api/lives/participant/token')
        .send({
          ticket: 'valid-participant-ticket',
        })
        .expect(200)

      expect(
        serviceMocks.createParticipantToken,
      ).toHaveBeenCalledWith('valid-participant-ticket')

      expect(response.body.data).toEqual({
        token: 'fake-livekit-jwt',
        serverUrl: 'ws://127.0.0.1:7880',
        roomName: `live-${LIVE_ID}`,
      })
    })

    it('refuse un ticket absent', async () => {
      await request(app)
        .post('/api/lives/participant/token')
        .send({})
        .expect(400)

      expect(
        serviceMocks.createParticipantToken,
      ).not.toHaveBeenCalled()
    })

    it('refuse un ticket vide', async () => {
      await request(app)
        .post('/api/lives/participant/token')
        .send({
          ticket: '   ',
        })
        .expect(400)

      expect(
        serviceMocks.createParticipantToken,
      ).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/lives/:sessionId/start', () => {
    it('refuse le démarrage sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/start`)
        .expect(401)

      expect(serviceMocks.start).not.toHaveBeenCalled()
    })

    it('refuse le démarrage par un apprenant', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/start`)
        .set('Authorization', 'Bearer learner')
        .expect(403)

      expect(serviceMocks.start).not.toHaveBeenCalled()
    })

    it('refuse le démarrage par un administrateur', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/start`)
        .set('Authorization', 'Bearer admin')
        .expect(403)

      expect(serviceMocks.start).not.toHaveBeenCalled()
    })

    it('permet à un enseignant de démarrer un Live', async () => {
      const response = await request(app)
        .post(`/api/lives/${LIVE_ID}/start`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.start).toHaveBeenCalledWith(
        LIVE_ID,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )

      expect(response.body.data).toEqual(
        liveMock.toSafeJSON(),
      )
    })

    it('refuse un identifiant de session invalide', async () => {
      await request(app)
        .post('/api/lives/identifiant-invalide/start')
        .set('Authorization', 'Bearer teacher')
        .expect(400)

      expect(serviceMocks.start).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/lives/:liveId/join', () => {
    it('refuse l’accès sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/join`)
        .expect(401)

      expect(serviceMocks.joinAsLearner).not.toHaveBeenCalled()
    })

    it('refuse l’accès à un enseignant', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/join`)
        .set('Authorization', 'Bearer teacher')
        .expect(403)

      expect(serviceMocks.joinAsLearner).not.toHaveBeenCalled()
    })

    it('permet à un apprenant de demander son accès', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/join`)
        .set('Authorization', 'Bearer learner')
        .expect(201)

      expect(serviceMocks.joinAsLearner).toHaveBeenCalledWith(
        LIVE_ID,
        {
          id: USER_ID,
          role: 'learner',
        },
      )
    })
  })

  describe('GET /api/lives/:liveId/participants', () => {
    it('refuse l’accès sans authentification', async () => {
      await request(app)
        .get(`/api/lives/${LIVE_ID}/participants`)
        .expect(401)

      expect(
        serviceMocks.listWaitingParticipants,
      ).not.toHaveBeenCalled()
    })

    it('refuse l’accès à un apprenant', async () => {
      await request(app)
        .get(`/api/lives/${LIVE_ID}/participants`)
        .set('Authorization', 'Bearer learner')
        .expect(403)
    })

    it('permet à un enseignant de consulter les demandes', async () => {
      const response = await request(app)
        .get(`/api/lives/${LIVE_ID}/participants`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(
        serviceMocks.listWaitingParticipants,
      ).toHaveBeenCalledWith(LIVE_ID, {
        id: USER_ID,
        role: 'teacher',
      })

      expect(response.body.data).toEqual([
        SAFE_PARTICIPANT,
      ])

      expect(response.body.data[0]).not.toHaveProperty(
        'ticketHash',
      )
    })
  })

  describe('POST /api/lives/:liveId/participants/:participantId/admit', () => {
    it('permet à un enseignant de traiter une demande', async () => {
      const response = await request(app)
        .post(
          `/api/lives/${LIVE_ID}/participants/${PARTICIPANT_ID}/admit`,
        )
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.admitParticipant).toHaveBeenCalledWith(
        LIVE_ID,
        PARTICIPANT_ID,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )

      expect(response.body.data.participant).toEqual(
        SAFE_PARTICIPANT,
      )

      expect(response.body.data.ticket).toBe(
        'admission-ticket',
      )
    })

    it('refuse un identifiant de participant invalide', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/participants/invalid/admit`)
        .set('Authorization', 'Bearer teacher')
        .expect(400)

      expect(serviceMocks.admitParticipant).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/lives/:liveId/participants/:participantId/reject', () => {
    it('permet à un enseignant de refuser une demande', async () => {
      await request(app)
        .post(
          `/api/lives/${LIVE_ID}/participants/${PARTICIPANT_ID}/reject`,
        )
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.rejectParticipant).toHaveBeenCalledWith(
        LIVE_ID,
        PARTICIPANT_ID,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )
    })
  })
  describe('POST /api/lives/:liveId/end', () => {
    it('refuse la fin sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/end`)
        .expect(401)

      expect(serviceMocks.end).not.toHaveBeenCalled()
    })

    it('termine le Live pour son enseignant propriétaire', async () => {
      const response = await request(app)
        .post(`/api/lives/${LIVE_ID}/end`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.end).toHaveBeenCalledWith(LIVE_ID, {
        id: USER_ID,
        role: 'teacher',
      })
      expect(response.body.data.status).toBe('ended')
    })
  })

  describe('GET /api/lives', () => {
    it('refuse la liste sans authentification', async () => {
      await request(app).get('/api/lives').expect(401)

      expect(serviceMocks.listTeacherLives).not.toHaveBeenCalled()
    })

    it('refuse la liste à un apprenant', async () => {
      await request(app)
        .get('/api/lives')
        .set('Authorization', 'Bearer learner')
        .expect(403)
    })

    it('liste les Lives de l’enseignant', async () => {
      const response = await request(app)
        .get('/api/lives')
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.listTeacherLives).toHaveBeenCalledWith({
        id: USER_ID,
        role: 'teacher',
      })
      expect(response.body.data).toHaveLength(1)
    })
  })

  describe('GET /api/lives/learner', () => {
    it('refuse la liste à un enseignant', async () => {
      await request(app)
        .get('/api/lives/learner')
        .set('Authorization', 'Bearer teacher')
        .expect(403)
    })

    it('liste les Lives des cours de l’apprenant', async () => {
      const response = await request(app)
        .get('/api/lives/learner')
        .set('Authorization', 'Bearer learner')
        .expect(200)

      expect(serviceMocks.listLearnerLives).toHaveBeenCalledWith({
        id: USER_ID,
        role: 'learner',
      })
      expect(response.body.data).toHaveLength(1)
    })
  })

  describe('GET /api/lives/public/:slug', () => {
    it('retourne les informations publiques sans authentification', async () => {
      const response = await request(app)
        .get('/api/lives/public/test-live')
        .expect(200)

      expect(serviceMocks.getPublicLive).toHaveBeenCalledWith(
        'test-live',
      )
      expect(response.body.data.slug).toBe('test-live')
    })
  })

  describe('GET /api/lives/public/participants/:participantId/status', () => {
    it('retourne le statut public du participant', async () => {
      const response = await request(app)
        .get(
          `/api/lives/public/participants/${PARTICIPANT_ID}/status`,
        )
        .expect(200)

      expect(
        serviceMocks.getParticipantStatus,
      ).toHaveBeenCalledWith(PARTICIPANT_ID)
      expect(response.body.data.live_status).toBe('live')
      expect(response.body.data.access_mode).toBe(
        'public_waiting_room',
      )
    })
  })

  describe('POST /api/lives/public/participants/:participantId/ticket', () => {
    it('délivre un ticket après admission', async () => {
      const response = await request(app)
        .post(
          `/api/lives/public/participants/${PARTICIPANT_ID}/ticket`,
        )
        .expect(200)

      expect(
        serviceMocks.issueWaitingRoomTicket,
      ).toHaveBeenCalledWith(PARTICIPANT_ID)
      expect(response.body.data.ticket).toBe(
        'waiting-room-ticket',
      )
    })
  })

  describe('POST /api/lives/:liveId/teacher-token', () => {
    it('refuse la génération sans authentification', async () => {
      await request(app)
        .post(`/api/lives/${LIVE_ID}/teacher-token`)
        .expect(401)

      expect(serviceMocks.createTeacherToken).not.toHaveBeenCalled()
    })

    it('génère un JWT LiveKit pour l’enseignant', async () => {
      const response = await request(app)
        .post(`/api/lives/${LIVE_ID}/teacher-token`)
        .set('Authorization', 'Bearer teacher')
        .expect(200)

      expect(serviceMocks.createTeacherToken).toHaveBeenCalledWith(
        LIVE_ID,
        {
          id: USER_ID,
          role: 'teacher',
        },
      )
      expect(response.body.data.token).toBe('teacher-livekit-jwt')
    })
  })
})
