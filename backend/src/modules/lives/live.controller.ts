
import type { Request, Response } from 'express'

import { sendSuccess } from '../../shared/api-response.js'
import {
  LiveService,
  type CreateLiveInput,
} from './live.service.js'
import type { ListEndedLivesQuery } from './live.schema.js'

const liveService = new LiveService()

function getActor(request: Request) {
  const auth = request.auth!

  return {
    id: auth.userId,
    role: auth.role,
  }
}

export const LiveController = {
  async create(request: Request, response: Response) {
    const body = request.validated!.body as CreateLiveInput

    const live = await liveService.create(body, getActor(request))

    return sendSuccess(response, live.toSafeJSON(), 201)
  },

  async listMine(request: Request, response: Response) {
    const lives = await liveService.listTeacherLives(
      getActor(request),
    )

    return sendSuccess(
      response,
      lives.map((live) => live.toSafeJSON()),
    )
  },

  async listLearner(request: Request, response: Response) {
    const lives = await liveService.listLearnerLives(
      getActor(request),
    )

    return sendSuccess(
      response,
      lives.map((live) => live.toSafeJSON()),
    )
  },

  async listEnded(request: Request, response: Response) {
    const query = request.validated!.query as ListEndedLivesQuery

    const result = await liveService.listEndedLives(getActor(request), {
      page: query.page,
      perPage: query.per_page,
      search: query.search,
      duration: query.duration,
      sort: query.sort,
    })

    return sendSuccess(
      response,
      result.lives.map((live) => live.toSafeJSON()),
      200,
      result.pagination,
    )
  },

  async getEndedDetails(request: Request, response: Response) {
    const { liveId } = request.validated!.params as {
      liveId: string
    }

    const result = await liveService.getEndedLiveDetails(
      liveId,
      getActor(request),
    )

    return sendSuccess(response, {
      live: result.live.toSafeJSON(),
      participants: result.participants.map((participant) =>
        participant.toDetailedJSON(),
      ),
    })
  },

  async getPublic(request: Request, response: Response) {
    const { slug } = request.validated!.params as {
      slug: string
    }

    const live = await liveService.getPublicLive(slug)

    return sendSuccess(response, live.toSafeJSON())
  },

  async start(request: Request, response: Response) {
    const { sessionId } = request.validated!.params as {
      sessionId: string
    }

    const live = await liveService.start(
      sessionId,
      getActor(request),
    )

    return sendSuccess(response, live.toSafeJSON())
  },

  async end(request: Request, response: Response) {
    const { liveId } = request.validated!.params as {
      liveId: string
    }

    const live = await liveService.end(
      liveId,
      getActor(request),
    )

    return sendSuccess(response, live.toSafeJSON())
  },

  async createTeacherToken(
    request: Request,
    response: Response,
  ) {
    const { liveId } = request.validated!.params as {
      liveId: string
    }

    const result = await liveService.createTeacherToken(
      liveId,
      getActor(request),
    )

    return sendSuccess(response, result)
  },

  async joinPublic(request: Request, response: Response) {
    const { slug } = request.validated!.params as {
      slug: string
    }

    const body = request.validated!.body as {
      name: string
      email: string
    }

    const result = await liveService.joinPublic(slug, body)

    return sendSuccess(
      response,
      {
        participant: result.participant.toSafeJSON(),
        ticket: result.ticket,
      },
      201,
    )
  },

  async joinAsLearner(request: Request, response: Response) {
    const { liveId } = request.validated!.params as {
      liveId: string
    }

    const result = await liveService.joinAsLearner(
      liveId,
      getActor(request),
    )

    return sendSuccess(
      response,
      {
        participant: result.participant.toSafeJSON(),
        ticket: result.ticket,
      },
      201,
    )
  },

  async getParticipantStatus(
    request: Request,
    response: Response,
  ) {
    const { participantId } = request.validated!.params as {
      participantId: string
    }

    const result = await liveService.getParticipantStatus(
      participantId,
    )

    return sendSuccess(response, {
      participant: result.participant.toSafeJSON(),
      live_status: result.live.status,
      live_title: result.live.title,
      access_mode: result.live.accessMode,
    })
  },

  async issueParticipantTicket(
    request: Request,
    response: Response,
  ) {
    const { participantId } = request.validated!.params as {
      participantId: string
    }

    const result =
      await liveService.issueWaitingRoomTicket(participantId)

    return sendSuccess(response, {
      participant: result.participant.toSafeJSON(),
      ticket: result.ticket,
    })
  },

  async createParticipantToken(request: Request, response: Response) {
    const { ticket } = request.validated!.body as {
      ticket: string
    }

    const result = await liveService.createParticipantToken(ticket)

    return sendSuccess(response, result)
  },

  async listWaitingParticipants(
    request: Request,
    response: Response,
  ) {
    const { liveId } = request.validated!.params as {
      liveId: string
    }

    const participants =
      await liveService.listWaitingParticipants(
        liveId,
        getActor(request),
      )

    return sendSuccess(
      response,
      participants.map((participant) => participant.toSafeJSON()),
    )
  },

  async admitParticipant(request: Request, response: Response) {
    const { liveId, participantId } =
      request.validated!.params as {
        liveId: string
        participantId: string
      }

    const result = await liveService.admitParticipant(
      liveId,
      participantId,
      getActor(request),
    )

    return sendSuccess(
      response,
      {
        participant: result.participant.toSafeJSON(),
        ticket: result.ticket,
      },
    )
  },

  async rejectParticipant(request: Request, response: Response) {
    const { liveId, participantId } =
      request.validated!.params as {
        liveId: string
        participantId: string
      }

    const participant = await liveService.rejectParticipant(
      liveId,
      participantId,
      getActor(request),
    )

    return sendSuccess(
      response,
      participant.toSafeJSON(),
    )
  },
}
