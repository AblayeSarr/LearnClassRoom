
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LiveService } from './live.service.js'
import type { ILiveRepository } from './live.repository.js'

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors.js'

describe('LiveService', () => {
  let service: LiveService

  const course = {
    id: 'course-1',
    creatorId: 'teacher-1',
  }

  const live = {
    id: 'live-1',
    title: 'Live TypeScript',
    courseId: 'course-1',
    teacherId: 'teacher-1',
    accessMode: 'public',
    status: 'scheduled',
    slug: 'slug-public',
  }

  const participant = {
    id: 'participant-1',
    liveId: 'live-1',
    userId: null,
    guestName: 'Ablaye',
    guestEmail: 'ablaye@example.com',
    status: 'admitted',
  }

  const lives = {
    create: vi.fn(),
    findById: vi.fn(),
    findDetailsById: vi.fn(),
    findBySlug: vi.fn(),
    updateStatus: vi.fn(),
    startIfScheduled: vi.fn(),
    listByTeacher: vi.fn(),
    listByCourseIds: vi.fn(),
    listEnded: vi.fn(),
    createParticipant: vi.fn(),
    findParticipantById: vi.fn(),
    findParticipantByIdOnly: vi.fn(),
    findParticipantByGuestEmail: vi.fn(),
    findParticipantByUser: vi.fn(),
    findParticipantByTicketHash: vi.fn(),
    listParticipants: vi.fn(),
    updateParticipantStatus: vi.fn(),
    issueTicket: vi.fn(),
    consumeTicket: vi.fn(),
    transitionParticipantStatus: vi.fn(),
  }

  const courses = {
    findById: vi.fn(),
  }

  const enrollments = {
    findByCourseAndLearner: vi.fn(),
    findByLearner: vi.fn(),
  }

  const liveKit = {
    ensureRoom: vi.fn(),
    assertConfigured: vi.fn(),
    createParticipantToken: vi.fn(),
  }

  const teacher = {
    id: 'teacher-1',
    role: 'teacher' as const,
  }

  beforeEach(() => {
    vi.clearAllMocks()

    lives.create.mockResolvedValue(live)
    lives.findById.mockResolvedValue(live)
    lives.findDetailsById.mockResolvedValue({
      ...live,
      status: 'ended',
      endedAt: new Date('2026-12-01T11:00:00.000Z'),
    })
    lives.findBySlug.mockResolvedValue(live)
    lives.listByTeacher.mockResolvedValue([live])
    lives.listByCourseIds.mockResolvedValue([live])
    lives.listEnded.mockResolvedValue({ rows: [live], count: 1 })
    lives.findParticipantByGuestEmail.mockResolvedValue(null)
    lives.findParticipantByUser.mockResolvedValue(null)
    lives.findParticipantByIdOnly.mockResolvedValue(participant)
    lives.startIfScheduled.mockResolvedValue({
      ...live,
      status: 'live',
    })
    lives.createParticipant.mockResolvedValue(participant)
    lives.findParticipantById.mockResolvedValue(participant)
    lives.listParticipants.mockResolvedValue([participant])
    lives.updateParticipantStatus.mockResolvedValue(participant)
    lives.issueTicket.mockResolvedValue(participant)
    lives.consumeTicket.mockResolvedValue(participant)
    lives.transitionParticipantStatus.mockResolvedValue(participant)

    courses.findById.mockResolvedValue(course)

    enrollments.findByCourseAndLearner.mockResolvedValue({
      id: 'enrollment-1',
    })

    enrollments.findByLearner.mockResolvedValue([
      { courseId: 'course-1' },
      { courseId: 'course-2' },
    ])

    liveKit.ensureRoom.mockResolvedValue({
      name: 'live-live-1',
    })

    liveKit.assertConfigured.mockImplementation(() => undefined)

    liveKit.createParticipantToken.mockResolvedValue({
      token: 'fake-livekit-jwt',
      serverUrl: 'ws://127.0.0.1:7880',
      roomName: 'live-live-1',
    })

    service = new LiveService(
      lives as unknown as ILiveRepository,
      courses as never,
      enrollments as never,
      liveKit as never,
    )
  })

  // CRÉATION D'UN LIVE

  it('doit permettre à un enseignant de créer un Live pour son cours', async () => {
    await service.create(
      {
        title: 'Live TypeScript',
        courseId: 'course-1',
        accessMode: 'public',
        scheduledAt: '2027-01-15T10:00:00.000Z',
        duration: 60,
      },
      teacher,
    )

    expect(courses.findById).toHaveBeenCalledWith('course-1')

    expect(lives.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Live TypeScript',
        courseId: 'course-1',
        teacherId: 'teacher-1',
        accessMode: 'public',
        scheduledAt: new Date('2027-01-15T10:00:00.000Z'),
        duration: 60,
      }),
    )
  })

  it('ne doit pas permettre à un apprenant de créer un Live', async () => {
    await expect(
      service.create(
        {
          title: 'Live interdit',
          courseId: 'course-1',
          accessMode: 'public',
          scheduledAt: '2027-01-15T10:00:00.000Z',
          duration: 60,
        },
        {
          id: 'learner-1',
          role: 'learner',
        },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(lives.create).not.toHaveBeenCalled()
  })

  it('ne doit pas permettre à un enseignant de créer un Live pour le cours d’un autre enseignant', async () => {
    courses.findById.mockResolvedValue({
      ...course,
      creatorId: 'other-teacher',
    })

    await expect(
      service.create(
        {
          title: 'Live interdit',
          courseId: 'course-1',
          accessMode: 'public',
          scheduledAt: '2027-01-15T10:00:00.000Z',
          duration: 60,
        },
        teacher,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(lives.create).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le cours est introuvable', async () => {
    courses.findById.mockResolvedValue(null)

    await expect(
      service.create(
        {
          title: 'Live TypeScript',
          courseId: 'unknown-course',
          accessMode: 'public',
          scheduledAt: '2027-01-15T10:00:00.000Z',
          duration: 60,
        },
        teacher,
      ),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  // DÉMARRAGE D'UN LIVE AVEC LIVEKIT

  it('doit permettre à l’enseignant propriétaire de démarrer son Live', async () => {
    const result = await service.start('live-1', teacher)

    expect(lives.findById).toHaveBeenCalledWith('live-1')

    expect(liveKit.ensureRoom).toHaveBeenCalledWith('live-1')

    expect(lives.startIfScheduled).toHaveBeenCalledWith(
      'live-1',
      expect.any(Date),
    )

    expect(result.status).toBe('live')
  })

  it('ne doit pas permettre à un apprenant de démarrer un Live', async () => {
    await expect(
      service.start('live-1', {
        id: 'learner-1',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(liveKit.ensureRoom).not.toHaveBeenCalled()
    expect(lives.startIfScheduled).not.toHaveBeenCalled()
  })

  it('ne doit pas permettre à un autre enseignant de démarrer le Live', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      teacherId: 'other-teacher',
    })

    await expect(
      service.start('live-1', {
        id: 'other-teacher-2',
        role: 'teacher',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(liveKit.ensureRoom).not.toHaveBeenCalled()
    expect(lives.startIfScheduled).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le Live à démarrer est introuvable', async () => {
    lives.findById.mockResolvedValue(null)

    await expect(
      service.start('unknown-live', teacher),
    ).rejects.toBeInstanceOf(NotFoundError)

    expect(liveKit.ensureRoom).not.toHaveBeenCalled()
  })

  it('ne doit pas redémarrer un Live terminé', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      status: 'ended',
    })

    await expect(
      service.start('live-1', teacher),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(liveKit.ensureRoom).not.toHaveBeenCalled()
    expect(lives.startIfScheduled).not.toHaveBeenCalled()
  })

  it('doit réutiliser la salle si le Live est déjà démarré', async () => {
    const activeLive = {
      ...live,
      status: 'live',
    }

    lives.findById.mockResolvedValue(activeLive)

    const result = await service.start('live-1', teacher)

    expect(liveKit.ensureRoom).toHaveBeenCalledWith('live-1')

    expect(lives.startIfScheduled).not.toHaveBeenCalled()

    expect(result).toBe(activeLive)
  })

  it('doit créer la salle LiveKit avant de modifier le statut du Live', async () => {
    await service.start('live-1', teacher)

    expect(liveKit.ensureRoom).toHaveBeenCalledTimes(1)
    expect(lives.startIfScheduled).toHaveBeenCalledTimes(1)

    const ensureRoomOrder =
      liveKit.ensureRoom.mock.invocationCallOrder[0]

    const startOrder =
      lives.startIfScheduled.mock.invocationCallOrder[0]

    expect(ensureRoomOrder).toBeDefined()
    expect(startOrder).toBeDefined()
    expect(ensureRoomOrder!).toBeLessThan(startOrder!)
  })

  it('ne doit pas démarrer le Live si la création de la salle LiveKit échoue', async () => {
    liveKit.ensureRoom.mockRejectedValue(
      new Error('LiveKit indisponible'),
    )

    await expect(
      service.start('live-1', teacher),
    ).rejects.toThrow('LiveKit indisponible')

    expect(lives.startIfScheduled).not.toHaveBeenCalled()
  })

  it('doit accepter qu’une autre requête ait démarré le Live simultanément', async () => {
    lives.startIfScheduled.mockResolvedValue(null)

    lives.findById
      .mockResolvedValueOnce({
        ...live,
        status: 'scheduled',
      })
      .mockResolvedValueOnce({
        ...live,
        status: 'live',
      })

    const result = await service.start('live-1', teacher)

    expect(lives.startIfScheduled).toHaveBeenCalledTimes(1)
    expect(result.status).toBe('live')
  })

  it('doit permettre à l’enseignant propriétaire de terminer un Live actif', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      status: 'live',
    })
    lives.updateStatus.mockResolvedValue({
      ...live,
      status: 'ended',
    })

    const result = await service.end('live-1', teacher)

    expect(lives.updateStatus).toHaveBeenCalledWith(
      'live-1',
      'ended',
      expect.any(Date),
    )
    expect(result.status).toBe('ended')
  })

  it('ne doit pas terminer un Live qui n’a pas démarré', async () => {
    await expect(
      service.end('live-1', teacher),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(lives.updateStatus).not.toHaveBeenCalled()
  })

  // ACCÈS PUBLIC

  it('doit permettre à un invité de rejoindre un Live public directement', async () => {
    const result = await service.joinPublic('slug-public', {
      name: 'Ablaye',
      email: 'ablaye@example.com',
    })

    expect(lives.createParticipant).toHaveBeenCalledWith(
      expect.objectContaining({
        liveId: 'live-1',
        guestName: 'Ablaye',
        guestEmail: 'ablaye@example.com',
        status: 'admitted',
      }),
    )

    expect(result.ticket).toBeTruthy()
  })

  it('doit placer un invité en attente pour un Live avec salle d’attente', async () => {
    lives.findBySlug.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    const result = await service.joinPublic('slug-public', {
      name: 'Ablaye',
      email: 'ablaye@example.com',
    })

    expect(lives.createParticipant).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'waiting',
      }),
    )

    expect(result.ticket).toBeNull()
  })

  it('ne doit pas autoriser un invité à rejoindre un Live réservé aux inscrits', async () => {
    lives.findBySlug.mockResolvedValue({
      ...live,
      accessMode: 'enrolled_only',
    })

    await expect(
      service.joinPublic('slug-public', {
        name: 'Ablaye',
        email: 'ablaye@example.com',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(lives.createParticipant).not.toHaveBeenCalled()
  })

  it('ne doit pas permettre de rejoindre un Live terminé', async () => {
    lives.findBySlug.mockResolvedValue({
      ...live,
      status: 'ended',
    })

    await expect(
      service.joinPublic('slug-public', {
        name: 'Ablaye',
        email: 'ablaye@example.com',
      }),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(lives.createParticipant).not.toHaveBeenCalled()
  })

  it('doit renvoyer une erreur si le Live public est introuvable', async () => {
    lives.findBySlug.mockResolvedValue(null)

    await expect(
      service.joinPublic('slug-inexistant', {
        name: 'Ablaye',
        email: 'ablaye@example.com',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  // ACCÈS DES APPRENANTS INSCRITS

  it('doit autoriser un apprenant inscrit à rejoindre un Live réservé aux inscrits', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'enrolled_only',
    })

    const result = await service.joinAsLearner('live-1', {
      id: 'learner-1',
      role: 'learner',
    })

    expect(enrollments.findByCourseAndLearner).toHaveBeenCalledWith(
      'course-1',
      'learner-1',
    )

    expect(result.ticket).toBeTruthy()
  })

  it('ne doit pas autoriser un apprenant non inscrit', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'enrolled_only',
    })

    enrollments.findByCourseAndLearner.mockResolvedValue(null)

    await expect(
      service.joinAsLearner('live-1', {
        id: 'learner-1',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('ne doit pas permettre à un apprenant de rejoindre un Live terminé', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'enrolled_only',
      status: 'ended',
    })

    await expect(
      service.joinAsLearner('live-1', {
        id: 'learner-1',
        role: 'learner',
      }),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(enrollments.findByCourseAndLearner).not.toHaveBeenCalled()
  })

  // SALLE D'ATTENTE

  it('doit retourner les participants en attente à l’enseignant propriétaire', async () => {
    await service.listWaitingParticipants('live-1', teacher)

    expect(lives.listParticipants).toHaveBeenCalledWith(
      'live-1',
      'waiting',
    )
  })

  it('ne doit pas permettre à un autre enseignant de consulter la salle d’attente', async () => {
    await expect(
      service.listWaitingParticipants('live-1', {
        id: 'other-teacher',
        role: 'teacher',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(lives.listParticipants).not.toHaveBeenCalled()
  })

  it('doit permettre à l’enseignant propriétaire d’accepter atomiquement un participant', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    lives.findParticipantById.mockResolvedValue({
      ...participant,
      status: 'waiting',
    })

    await service.admitParticipant(
      'live-1',
      'participant-1',
      teacher,
    )

    expect(lives.transitionParticipantStatus).toHaveBeenCalledWith(
      'live-1',
      'participant-1',
      'waiting',
      'admitted',
      expect.objectContaining({
        hash: expect.any(String),
        expiresAt: expect.any(Date),
      }),
    )
  })

  it('ne doit pas accepter un participant déjà traité', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    lives.findParticipantById.mockResolvedValue({
      ...participant,
      status: 'admitted',
    })

    await expect(
      service.admitParticipant(
        'live-1',
        'participant-1',
        teacher,
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(lives.transitionParticipantStatus).not.toHaveBeenCalled()
  })

  it('doit permettre à l’enseignant propriétaire de refuser atomiquement un participant', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    lives.findParticipantById.mockResolvedValue({
      ...participant,
      status: 'waiting',
    })

    await service.rejectParticipant(
      'live-1',
      'participant-1',
      teacher,
    )

    expect(lives.transitionParticipantStatus).toHaveBeenCalledWith(
      'live-1',
      'participant-1',
      'waiting',
      'rejected',
    )
  })

  it('ne doit pas refuser un participant déjà traité', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    lives.findParticipantById.mockResolvedValue({
      ...participant,
      status: 'admitted',
    })

    await expect(
      service.rejectParticipant(
        'live-1',
        'participant-1',
        teacher,
      ),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(lives.transitionParticipantStatus).not.toHaveBeenCalled()
  })

  it('doit détecter une demande traitée simultanément', async () => {
    lives.findById.mockResolvedValue({
      ...live,
      accessMode: 'public_waiting_room',
    })

    lives.findParticipantById.mockResolvedValue({
      ...participant,
      status: 'waiting',
    })

    lives.transitionParticipantStatus.mockResolvedValue(null)

    await expect(
      service.admitParticipant(
        'live-1',
        'participant-1',
        teacher,
      ),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  // TICKETS D'ACCÈS

  it('doit refuser un ticket invalide', async () => {
    lives.consumeTicket.mockResolvedValue(null)

    await expect(
      service.consumeParticipantTicket('ticket-invalide'),
    ).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('doit refuser un ticket vide', async () => {
    await expect(
      service.consumeParticipantTicket(''),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    expect(lives.consumeTicket).not.toHaveBeenCalled()
  })

  it('doit accepter un ticket valide selon le dépôt', async () => {
    const result = await service.consumeParticipantTicket(
      'ticket-valide',
    )

    expect(lives.consumeTicket).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Date),
    )

    expect(result).toBeDefined()
  })

  // GÉNÉRATION DU JWT LIVEKIT

  it('doit générer un JWT LiveKit pour un participant avec un ticket valide', async () => {
    const result = await service.createParticipantToken('ticket-valide')

    expect(liveKit.assertConfigured).toHaveBeenCalledTimes(1)

    expect(lives.consumeTicket).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Date),
    )

    expect(liveKit.createParticipantToken).toHaveBeenCalledWith(
      'participant-1',
      'live-live-1',
    )

    expect(result).toEqual({
      token: 'fake-livekit-jwt',
      serverUrl: 'ws://127.0.0.1:7880',
      roomName: 'live-live-1',
    })
  })

  it('doit vérifier la configuration LiveKit avant de consommer le ticket', async () => {
    liveKit.assertConfigured.mockImplementation(() => {
      throw new Error('Configuration LiveKit incomplète')
    })

    await expect(
      service.createParticipantToken('ticket-valide'),
    ).rejects.toThrow('Configuration LiveKit incomplète')

    expect(lives.consumeTicket).not.toHaveBeenCalled()
    expect(liveKit.createParticipantToken).not.toHaveBeenCalled()
  })

  it('ne doit pas générer de JWT avec un ticket invalide ou expiré', async () => {
    lives.consumeTicket.mockResolvedValue(null)

    await expect(
      service.createParticipantToken('ticket-invalide'),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    expect(liveKit.assertConfigured).toHaveBeenCalledTimes(1)
    expect(liveKit.createParticipantToken).not.toHaveBeenCalled()
  })

  it('ne doit pas générer de JWT si le ticket a déjà été utilisé', async () => {
    lives.consumeTicket.mockResolvedValue(null)

    await expect(
      service.createParticipantToken('ticket-deja-utilise'),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    expect(liveKit.createParticipantToken).not.toHaveBeenCalled()
  })

  it('doit lister les lives terminés de l’enseignant avec pagination', async () => {
    const result = await service.listEndedLives(teacher, {
      page: 2,
      perPage: 8,
      search: 'Type',
      duration: 'medium',
      sort: 'date_asc',
    })

    expect(lives.listEnded).toHaveBeenCalledWith({
      page: 2,
      perPage: 8,
      search: 'Type',
      duration: 'medium',
      sort: 'date_asc',
      teacherId: 'teacher-1',
    })
    expect(result.lives).toEqual([live])
    expect(result.pagination).toEqual({
      page: 2,
      per_page: 8,
      total: 1,
      total_pages: 1,
    })
  })

  it('doit limiter les lives terminés aux cours de l’apprenant', async () => {
    const learner = {
      id: 'learner-1',
      role: 'learner' as const,
    }

    await service.listEndedLives(learner, {
      page: 1,
      perPage: 8,
    })

    expect(enrollments.findByLearner).toHaveBeenCalledWith('learner-1')
    expect(lives.listEnded).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      search: undefined,
      duration: undefined,
      sort: undefined,
      courseIds: ['course-1', 'course-2'],
    })
  })

  it('doit permettre à l’administrateur de voir tous les lives terminés', async () => {
    const admin = {
      id: 'admin-1',
      role: 'admin' as const,
    }

    await service.listEndedLives(admin, {
      page: 1,
      perPage: 8,
    })

    expect(enrollments.findByLearner).not.toHaveBeenCalled()
    expect(lives.listEnded).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      search: undefined,
      duration: undefined,
      sort: undefined,
    })
  })

  it('doit retourner le détail d’un Live terminé à l’administrateur', async () => {
    const admin = {
      id: 'admin-1',
      role: 'admin' as const,
    }

    const result = await service.getEndedLiveDetails(
      'live-1',
      admin,
    )

    expect(result.live.status).toBe('ended')
    expect(result.participants).toEqual([participant])
    expect(lives.listParticipants).toHaveBeenCalledWith('live-1')
  })

  it('ne doit pas retourner le détail d’un Live d’un autre enseignant', async () => {
    const otherTeacher = {
      id: 'teacher-2',
      role: 'teacher' as const,
    }

    await expect(
      service.getEndedLiveDetails('live-1', otherTeacher),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('ne doit pas retourner le détail à un apprenant non inscrit', async () => {
    const learner = {
      id: 'learner-1',
      role: 'learner' as const,
    }

    enrollments.findByCourseAndLearner.mockResolvedValue(null)

    await expect(
      service.getEndedLiveDetails('live-1', learner),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })
})
