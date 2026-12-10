import type { Pagination } from './api'

export type LiveAccessMode =
  | 'enrolled_only'
  | 'public'
  | 'public_waiting_room'

export type LiveStatus = 'scheduled' | 'live' | 'ended'

export type LiveParticipantStatus =
  | 'waiting'
  | 'admitted'
  | 'rejected'

export interface LiveCourse {
  id: string
  title: string
}

export interface LiveUser {
  id: string
  name: string
  email: string
}

export interface Live {
  id: string
  title: string
  course_id: string
  teacher_id: string
  access_mode: LiveAccessMode
  status: LiveStatus
  slug: string
  scheduled_at: string
  started_at: string | null
  ended_at: string | null
  duration: number
  course?: LiveCourse | null
  teacher?: LiveUser | null
  created_at: string
  updated_at: string
}

export interface LiveParticipant {
  id: string
  live_id: string
  user_id: string | null
  guest_name: string | null
  guest_email: string | null
  status: LiveParticipantStatus
  user?: LiveUser | null
  created_at: string
  updated_at: string
}

export interface CreateLivePayload {
  title: string
  courseId: string
  accessMode: LiveAccessMode
  scheduledAt: string
  duration: number
}

export interface LiveJoinResult {
  participant: LiveParticipant
  ticket: string | null
}

export interface LiveTicketResult {
  participant: LiveParticipant
  ticket: string
}

export interface LiveParticipantStatusResult {
  participant: LiveParticipant
  live_status: LiveStatus
  live_title: string
  access_mode: LiveAccessMode
}

export type LiveDurationRange = 'short' | 'medium' | 'long'
export type LiveDateSort = 'date_desc' | 'date_asc'

export interface EndedLiveFilters {
  page: number
  perPage: number
  search?: string
  duration?: LiveDurationRange
  sort?: LiveDateSort
}

export interface EndedLivesListData {
  lives: Live[]
  pagination: Pagination
}

export interface EndedLiveDetails {
  live: Live
  participants: LiveParticipant[]
}

export interface LiveKitToken {
  token: string
  serverUrl: string
  roomName: string
}
