import { apiRequest, apiRequestWithMeta } from './apiClient'
import type {
  CreateLivePayload,
  EndedLiveDetails,
  EndedLiveFilters,
  EndedLivesListData,
  Live,
  LiveJoinResult,
  LiveKitToken,
  LiveParticipant,
  LiveParticipantStatusResult,
  LiveTicketResult,
} from '../entities/live'

export async function getTeacherLives(
  signal?: AbortSignal,
): Promise<Live[]> {
  return apiRequest<Live[]>('/lives', { signal })
}

export async function getLearnerLives(
  signal?: AbortSignal,
): Promise<Live[]> {
  return apiRequest<Live[]>('/lives/learner', { signal })
}

export async function getEndedLives(
  filters: EndedLiveFilters,
  signal?: AbortSignal,
): Promise<EndedLivesListData> {
  const params = new URLSearchParams({
    page: String(filters.page),
    per_page: String(filters.perPage),
    sort: filters.sort ?? 'date_desc',
  })

  if (filters.search) params.set('search', filters.search)
  if (filters.duration) params.set('duration', filters.duration)

  const result = await apiRequestWithMeta<Live[]>(
    `/lives/ended?${params.toString()}`,
    { signal },
  )

  if (!result.meta) {
    throw new Error('La réponse du serveur est invalide.')
  }

  return { lives: result.data, pagination: result.meta }
}

export async function getEndedLiveDetails(
  liveId: string,
  signal?: AbortSignal,
): Promise<EndedLiveDetails> {
  return apiRequest<EndedLiveDetails>(
    `/lives/ended/${encodeURIComponent(liveId)}`,
    { signal },
  )
}

export async function getPublicLive(
  slug: string,
  signal?: AbortSignal,
): Promise<Live> {
  return apiRequest<Live>(`/lives/public/${encodeURIComponent(slug)}`, {
    signal,
    auth: false,
  })
}

export async function createLive(
  input: CreateLivePayload,
): Promise<Live> {
  return apiRequest<Live>('/lives', { method: 'POST', body: input })
}

export async function startLive(liveId: string): Promise<Live> {
  return apiRequest<Live>(
    `/lives/${encodeURIComponent(liveId)}/start`,
    { method: 'POST' },
  )
}

export async function endLive(liveId: string): Promise<Live> {
  return apiRequest<Live>(
    `/lives/${encodeURIComponent(liveId)}/end`,
    { method: 'POST' },
  )
}

export async function getTeacherToken(
  liveId: string,
): Promise<LiveKitToken> {
  return apiRequest<LiveKitToken>(
    `/lives/${encodeURIComponent(liveId)}/teacher-token`,
    { method: 'POST' },
  )
}

export async function joinAsLearner(
  liveId: string,
): Promise<LiveJoinResult> {
  return apiRequest<LiveJoinResult>(
    `/lives/${encodeURIComponent(liveId)}/join`,
    { method: 'POST' },
  )
}

export async function joinPublicLive(
  slug: string,
  input: { name: string; email: string },
): Promise<LiveJoinResult> {
  return apiRequest<LiveJoinResult>(
    `/lives/public/${encodeURIComponent(slug)}/join`,
    { method: 'POST', body: input, auth: false },
  )
}

export async function getParticipantStatus(
  participantId: string,
  signal?: AbortSignal,
): Promise<LiveParticipantStatusResult> {
  return apiRequest<LiveParticipantStatusResult>(
    `/lives/public/participants/${encodeURIComponent(participantId)}/status`,
    { signal, auth: false },
  )
}

export async function getParticipantTicket(
  participantId: string,
): Promise<LiveTicketResult> {
  return apiRequest<LiveTicketResult>(
    `/lives/public/participants/${encodeURIComponent(participantId)}/ticket`,
    { method: 'POST', auth: false },
  )
}

export async function exchangeTicket(
  ticket: string,
): Promise<LiveKitToken> {
  return apiRequest<LiveKitToken>('/lives/participant/token', {
    method: 'POST',
    body: { ticket },
    auth: false,
  })
}

export async function listWaitingParticipants(
  liveId: string,
  signal?: AbortSignal,
): Promise<LiveParticipant[]> {
  return apiRequest<LiveParticipant[]>(
    `/lives/${encodeURIComponent(liveId)}/participants`,
    { signal },
  )
}

export async function admitParticipant(
  liveId: string,
  participantId: string,
): Promise<LiveTicketResult> {
  return apiRequest<LiveTicketResult>(
    `/lives/${encodeURIComponent(liveId)}/participants/${encodeURIComponent(participantId)}/admit`,
    { method: 'POST' },
  )
}

export async function rejectParticipant(
  liveId: string,
  participantId: string,
): Promise<LiveParticipant> {
  return apiRequest<LiveParticipant>(
    `/lives/${encodeURIComponent(liveId)}/participants/${encodeURIComponent(participantId)}/reject`,
    { method: 'POST' },
  )
}
