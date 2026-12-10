
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import { createHash, randomUUID } from 'node:crypto'

import { testSequelize } from '../../database/sequelize.js'
import { initializeModels } from '../../database/models.js'

import { User } from '../../modules/users/user.model.js'
import { Course } from '../../modules/courses/course.model.js'
import { Live } from '../../modules/lives/live.model.js'
import { LiveParticipant } from '../../modules/lives/live-participant.model.js'
import { LiveRepository } from '../../modules/lives/live.repository.js'

describe('LiveRepository - intégration MySQL', () => {
  const repository = new LiveRepository()

  let teacherId = ''
  let courseId = ''
  let currentLive: Live | null = null
  let databaseConnected = false

  beforeAll(async () => {
    await testSequelize.authenticate()
    databaseConnected = true

    initializeModels(testSequelize)

    const teacher = await User.create({
      name: 'Enseignant test Live',
      email: `live-test-${randomUUID()}@example.test`,
      passwordHash: 'test-password-hash',
      role: 'teacher',
    })

    teacherId = teacher.id

    const course = await Course.create({
      title: 'Cours de test Live',
      description: 'Cours utilisé pour les tests du repository Live',
      creatorId: teacherId,
    })

    courseId = course.id
  })

  beforeEach(async () => {
    const live = await repository.create({
      title: 'Live de test',
      courseId,
      teacherId,
      accessMode: 'public_waiting_room',
      slug: `live-test-${randomUUID()}`,
      scheduledAt: new Date(),
      duration: 60,
    })

    currentLive = await repository.updateStatus(
      live.id,
      'live',
      new Date(),
    )

    if (!currentLive) {
      throw new Error('Impossible de démarrer le Live de test.')
    }
  })

  afterEach(async () => {
    if (currentLive) {
      await LiveParticipant.destroy({
        where: { liveId: currentLive.id },
      })

      await Live.destroy({
        where: { id: currentLive.id },
      })

      currentLive = null
    }
  })

  afterAll(async () => {
    if (courseId) {
      await Live.destroy({
        where: { courseId },
      })

      await Course.destroy({
        where: { id: courseId },
      })
    }

    if (teacherId) {
      await User.destroy({
        where: { id: teacherId },
      })
    }

    if (databaseConnected) {
      await testSequelize.close()
    }
  })

  async function createParticipant(
    status: 'waiting' | 'admitted' | 'rejected',
    ticketHash: string | null = null,
  ): Promise<LiveParticipant> {
    if (!currentLive) {
      throw new Error('Le Live de test est introuvable.')
    }

    return LiveParticipant.create({
      liveId: currentLive.id,
      userId: null,
      guestName: 'Participant de test',
      guestEmail: `participant-${randomUUID()}@example.test`,
      status,
      ticketHash,
      ticketExpiresAt: ticketHash
        ? new Date(Date.now() + 60_000)
        : null,
      ticketUsedAt: null,
    })
  }

  function generateTicketHash(): string {
    return createHash('sha256')
      .update(randomUUID())
      .digest('hex')
  }

  describe('startIfScheduled', () => {
    it('ne doit démarrer qu’une seule fois lors de deux requêtes simultanées', async () => {
      const scheduledLive = await repository.create({
        title: 'Live programmé pour test de concurrence',
        courseId,
        teacherId,
        accessMode: 'public',
        slug: `live-start-test-${randomUUID()}`,
        scheduledAt: new Date(),
        duration: 60,
      })

      try {
        expect(scheduledLive.status).toBe('scheduled')

        const startDate = new Date()
        startDate.setMilliseconds(0)

        const results = await Promise.all([
          repository.startIfScheduled(
            scheduledLive.id,
            startDate,
          ),
          repository.startIfScheduled(
            scheduledLive.id,
            startDate,
          ),
        ])

        const successfulTransitions = results.filter(
          (result) => result !== null,
        )

        const failedTransitions = results.filter(
          (result) => result === null,
        )

        expect(successfulTransitions).toHaveLength(1)
        expect(failedTransitions).toHaveLength(1)

        const updatedLive = await repository.findById(
          scheduledLive.id,
        )

        expect(updatedLive).not.toBeNull()
        expect(updatedLive?.status).toBe('live')
        expect(updatedLive?.startedAt).toBeInstanceOf(Date)
        expect(updatedLive?.startedAt?.getTime()).toBe(
          startDate.getTime(),
        )
        expect(updatedLive?.endedAt).toBeNull()
      } finally {
        await LiveParticipant.destroy({
          where: { liveId: scheduledLive.id },
        })

        await Live.destroy({
          where: { id: scheduledLive.id },
        })
      }
    })
  })

  describe('listEnded', () => {
    it('filtre les lives terminés par titre de cours, durée et enseignant', async () => {
      const endedAt = new Date()
      endedAt.setMilliseconds(0)

      await repository.updateStatus(
        currentLive!.id,
        'ended',
        endedAt,
      )

      const result = await repository.listEnded({
        page: 1,
        perPage: 8,
        teacherId,
        search: 'Cours de test Live',
        duration: 'medium',
        sort: 'date_desc',
      })

      expect(result.count).toBeGreaterThanOrEqual(1)
      expect(result.rows.map((live) => live.id)).toContain(
        currentLive!.id,
      )
      expect(result.rows.every((live) => live.status === 'ended')).toBe(
        true,
      )
    })
  })

  describe('transitionParticipantStatus', () => {
    it('ne doit accepter qu’une seule admission lors de deux requêtes simultanées', async () => {
      const participant = await createParticipant('waiting')

      const ticket = {
        hash: generateTicketHash(),
        expiresAt: new Date(Date.now() + 60_000),
      }

      const results = await Promise.all([
        repository.transitionParticipantStatus(
          currentLive!.id,
          participant.id,
          'waiting',
          'admitted',
          ticket,
        ),

        repository.transitionParticipantStatus(
          currentLive!.id,
          participant.id,
          'waiting',
          'admitted',
          ticket,
        ),
      ])

      const successfulTransitions = results.filter(
        (result) => result !== null,
      )

      expect(successfulTransitions).toHaveLength(1)

      const updatedParticipant =
        await repository.findParticipantById(
          currentLive!.id,
          participant.id,
        )

      expect(updatedParticipant?.status).toBe('admitted')
      expect(updatedParticipant?.ticketHash).toBe(ticket.hash)
      expect(updatedParticipant?.ticketUsedAt).toBeNull()
    })
  })

  describe('consumeTicket', () => {
    it('ne doit consommer un ticket qu’une seule fois lors de deux requêtes simultanées', async () => {
      const ticketHash = generateTicketHash()

      const participant = await createParticipant(
        'admitted',
        ticketHash,
      )

      const now = new Date()

      const results = await Promise.all([
        repository.consumeTicket(ticketHash, now),
        repository.consumeTicket(ticketHash, now),
      ])

      const successfulConsumptions = results.filter(
        (result) => result !== null,
      )

      expect(successfulConsumptions).toHaveLength(1)

      const updatedParticipant =
        await repository.findParticipantById(
          currentLive!.id,
          participant.id,
        )

      expect(updatedParticipant?.ticketUsedAt).toBeInstanceOf(Date)
    })

    it('doit refuser un ticket lorsque le Live est terminé', async () => {
      const ticketHash = generateTicketHash()

      const participant = await createParticipant(
        'admitted',
        ticketHash,
      )

      await repository.updateStatus(
        currentLive!.id,
        'ended',
        new Date(),
      )

      const result = await repository.consumeTicket(
        ticketHash,
        new Date(),
      )

      expect(result).toBeNull()

      const unchangedParticipant =
        await repository.findParticipantById(
          currentLive!.id,
          participant.id,
        )

      expect(unchangedParticipant?.ticketUsedAt).toBeNull()
    })

    it('doit refuser un ticket déjà consommé', async () => {
      const ticketHash = generateTicketHash()

      const participant = await createParticipant(
        'admitted',
        ticketHash,
      )

      const now = new Date()

      const firstResult = await repository.consumeTicket(
        ticketHash,
        now,
      )

      expect(firstResult).not.toBeNull()

      const secondResult = await repository.consumeTicket(
        ticketHash,
        new Date(now.getTime() + 1000),
      )

      expect(secondResult).toBeNull()
    })
  })
})
