
import { Op, type WhereOptions } from 'sequelize'

import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'

import { Live, type LiveAccessMode, type LiveStatus } from './live.model.js'
import {
  LiveParticipant,
  type LiveParticipantStatus,
} from './live-participant.model.js'

const COURSE_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'title'],
}

const TEACHER_INCLUDE = {
  model: User,
  as: 'teacher',
  attributes: ['id', 'name', 'email'],
}

const PARTICIPANT_USER_INCLUDE = {
  model: User,
  as: 'user',
  attributes: ['id', 'name', 'email'],
  required: false,
}

export interface CreateLiveRecord {
  title: string
  courseId: string
  teacherId: string
  accessMode: LiveAccessMode
  slug: string
  scheduledAt: Date
  duration: number
}

export interface CreateLiveParticipantRecord {
  liveId: string
  userId?: string | null
  guestName?: string | null
  guestEmail?: string | null
  status?: LiveParticipantStatus
}

export type LiveDurationRange = 'short' | 'medium' | 'long'
export type LiveDateSort = 'date_desc' | 'date_asc'

export interface ListEndedLivesInput {
  page: number
  perPage: number
  search?: string
  duration?: LiveDurationRange
  sort?: LiveDateSort
  teacherId?: string
  courseIds?: string[]
}

export interface ILiveRepository {
  create(data: CreateLiveRecord): Promise<Live>

  findById(id: string): Promise<Live | null>

  findDetailsById(id: string): Promise<Live | null>

  findBySlug(slug: string): Promise<Live | null>

  listByTeacher(teacherId: string): Promise<Live[]>

  listByCourseIds(courseIds: string[]): Promise<Live[]>

  listEnded(
    input: ListEndedLivesInput,
  ): Promise<{ rows: Live[]; count: number }>

  updateStatus(
    id: string,
    status: LiveStatus,
    date: Date,
  ): Promise<Live | null>

  startIfScheduled(
    id: string,
    date: Date,
  ): Promise<Live | null>

  createParticipant(
    data: CreateLiveParticipantRecord,
  ): Promise<LiveParticipant>

  findParticipantById(
    liveId: string,
    participantId: string,
  ): Promise<LiveParticipant | null>

  findParticipantByIdOnly(
    participantId: string,
  ): Promise<LiveParticipant | null>

  findParticipantByGuestEmail(
    liveId: string,
    email: string,
  ): Promise<LiveParticipant | null>

  findParticipantByUser(
    liveId: string,
    userId: string,
  ): Promise<LiveParticipant | null>

  findParticipantByTicketHash(
    ticketHash: string,
  ): Promise<LiveParticipant | null>

  listParticipants(
    liveId: string,
    status?: LiveParticipantStatus,
  ): Promise<LiveParticipant[]>

  updateParticipantStatus(
    liveId: string,
    participantId: string,
    status: LiveParticipantStatus,
  ): Promise<LiveParticipant | null>

  transitionParticipantStatus(
    liveId: string,
    participantId: string,
    expectedStatus: LiveParticipantStatus,
    newStatus: LiveParticipantStatus,
    ticket?: {
      hash: string
      expiresAt: Date
    },
  ): Promise<LiveParticipant | null>

  issueTicket(
    participantId: string,
    ticketHash: string,
    expiresAt: Date,
  ): Promise<LiveParticipant | null>

  consumeTicket(
    ticketHash: string,
    now: Date,
  ): Promise<LiveParticipant | null>
}

export class LiveRepository implements ILiveRepository {
  async create(data: CreateLiveRecord): Promise<Live> {
    return Live.create({
      title: data.title,
      courseId: data.courseId,
      teacherId: data.teacherId,
      accessMode: data.accessMode,
      slug: data.slug,
      status: 'scheduled',
      scheduledAt: data.scheduledAt,
      startedAt: null,
      endedAt: null,
      duration: data.duration,
    })
  }

  async findById(id: string): Promise<Live | null> {
    return Live.findByPk(id, {
      include: [COURSE_INCLUDE],
    })
  }

  async findDetailsById(id: string): Promise<Live | null> {
    return Live.findByPk(id, {
      include: [COURSE_INCLUDE, TEACHER_INCLUDE],
    })
  }

  async findBySlug(slug: string): Promise<Live | null> {
    return Live.findOne({
      where: { slug },
      include: [COURSE_INCLUDE],
    })
  }

  async listByTeacher(teacherId: string): Promise<Live[]> {
    return Live.findAll({
      where: { teacherId },
      include: [COURSE_INCLUDE],
      order: [['scheduledAt', 'ASC'], ['createdAt', 'DESC']],
    })
  }

  async listByCourseIds(courseIds: string[]): Promise<Live[]> {
    if (courseIds.length === 0) {
      return []
    }

    return Live.findAll({
      where: {
        courseId: {
          [Op.in]: courseIds,
        },
      },
      include: [COURSE_INCLUDE],
      order: [['scheduledAt', 'ASC'], ['createdAt', 'DESC']],
    })
  }

  async listEnded(
    input: ListEndedLivesInput,
  ): Promise<{ rows: Live[]; count: number }> {
    const durationWhere: WhereOptions =
      input.duration === 'short'
        ? { duration: { [Op.lt]: 30 } }
        : input.duration === 'medium'
          ? { duration: { [Op.between]: [30, 60] } }
          : input.duration === 'long'
            ? { duration: { [Op.gt]: 60 } }
            : {}

    const where: WhereOptions = {
      status: 'ended',
      ...durationWhere,
      ...(input.teacherId ? { teacherId: input.teacherId } : {}),
      ...(input.courseIds
        ? { courseId: { [Op.in]: input.courseIds } }
        : {}),
    }

    const courseInclude = input.search
      ? {
          ...COURSE_INCLUDE,
          where: { title: { [Op.like]: `%${input.search}%` } },
          required: true,
        }
      : COURSE_INCLUDE

    return Live.findAndCountAll({
      where,
      include: [courseInclude],
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      order: [
        ['endedAt', input.sort === 'date_asc' ? 'ASC' : 'DESC'],
        ['createdAt', 'DESC'],
      ],
    })
  }

  async updateStatus(
    id: string,
    status: LiveStatus,
    date: Date,
  ): Promise<Live | null> {
    const live = await Live.findByPk(id)

    if (!live) {
      return null
    }

    if (status === 'live') {
      await live.update({
        status,
        startedAt: date,
        endedAt: null,
      })
    } else if (status === 'ended') {
      await live.update({
        status,
        endedAt: date,
      })
    } else {
      await live.update({ status })
    }

    return live
  }

  /**
   * Démarre un Live uniquement s'il est encore programmé.
   *
   * La condition est appliquée directement en base de données :
   * une seule requête concurrente peut effectuer la transition.
   */
  async startIfScheduled(
    id: string,
    date: Date,
  ): Promise<Live | null> {
    const [updatedCount] = await Live.update(
      {
        status: 'live',
        startedAt: date,
        endedAt: null,
      },
      {
        where: {
          id,
          status: 'scheduled',
        },
      },
    )

    if (updatedCount !== 1) {
      return null
    }

    return this.findById(id)
  }

  async createParticipant(
    data: CreateLiveParticipantRecord,
  ): Promise<LiveParticipant> {
    return LiveParticipant.create({
      liveId: data.liveId,
      userId: data.userId ?? null,
      guestName: data.guestName ?? null,
      guestEmail: data.guestEmail ?? null,
      status: data.status ?? 'waiting',
      ticketHash: null,
      ticketExpiresAt: null,
      ticketUsedAt: null,
    })
  }

  async findParticipantById(
    liveId: string,
    participantId: string,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: {
        id: participantId,
        liveId,
      },
    })
  }

  async findParticipantByIdOnly(
    participantId: string,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findByPk(participantId)
  }

  async findParticipantByGuestEmail(
    liveId: string,
    email: string,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: {
        liveId,
        guestEmail: email,
      },
    })
  }

  async findParticipantByUser(
    liveId: string,
    userId: string,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: {
        liveId,
        userId,
      },
    })
  }

  async findParticipantByTicketHash(
    ticketHash: string,
  ): Promise<LiveParticipant | null> {
    return LiveParticipant.findOne({
      where: { ticketHash },
    })
  }

  async listParticipants(
    liveId: string,
    status?: LiveParticipantStatus,
  ): Promise<LiveParticipant[]> {
    return LiveParticipant.findAll({
      where: {
        liveId,
        ...(status ? { status } : {}),
      },
      include: [PARTICIPANT_USER_INCLUDE],
      order: [['createdAt', 'ASC']],
    })
  }

  async updateParticipantStatus(
    liveId: string,
    participantId: string,
    status: LiveParticipantStatus,
  ): Promise<LiveParticipant | null> {
    const participant = await this.findParticipantById(
      liveId,
      participantId,
    )

    if (!participant) {
      return null
    }

    await participant.update({ status })

    return participant
  }

  /**
   * Effectue une transition conditionnelle et atomique.
   *
   * Exemple : waiting -> admitted.
   * Une seule requête concurrente peut réussir.
   */
  async transitionParticipantStatus(
    liveId: string,
    participantId: string,
    expectedStatus: LiveParticipantStatus,
    newStatus: LiveParticipantStatus,
    ticket?: {
      hash: string
      expiresAt: Date
    },
  ): Promise<LiveParticipant | null> {
    const updateValues = {
      status: newStatus,
      ...(ticket
        ? {
            ticketHash: ticket.hash,
            ticketExpiresAt: ticket.expiresAt,
            ticketUsedAt: null,
          }
        : {}),
    }

    const [updatedCount] = await LiveParticipant.update(
      updateValues,
      {
        where: {
          id: participantId,
          liveId,
          status: expectedStatus,
        },
      },
    )

    if (updatedCount !== 1) {
      return null
    }

    return this.findParticipantById(liveId, participantId)
  }

  async issueTicket(
    participantId: string,
    ticketHash: string,
    expiresAt: Date,
  ): Promise<LiveParticipant | null> {
    const participant = await LiveParticipant.findByPk(participantId)

    if (!participant) {
      return null
    }

    await participant.update({
      ticketHash,
      ticketExpiresAt: expiresAt,
      ticketUsedAt: null,
    })

    return participant
  }

  /**
   * Consomme un ticket uniquement si le Live est actif.
   * Le verrouillage transactionnel empêche deux utilisations
   * simultanées du même ticket.
   */
  async consumeTicket(
    ticketHash: string,
    now: Date,
  ): Promise<LiveParticipant | null> {
    const sequelize = LiveParticipant.sequelize

    if (!sequelize) {
      throw new Error(
        'La connexion Sequelize des participants est indisponible.',
      )
    }

    return sequelize.transaction(async (transaction) => {
      const participant = await LiveParticipant.findOne({
        where: {
          ticketHash,
          status: 'admitted',
          ticketUsedAt: null,
          ticketExpiresAt: {
            [Op.gt]: now,
          },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })

      if (!participant) {
        return null
      }

      const live = await Live.findByPk(participant.liveId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })

      if (!live || live.status !== 'live') {
        return null
      }

      await participant.update(
        {
          ticketUsedAt: now,
        },
        { transaction },
      )

      return participant
    })
  }
}
