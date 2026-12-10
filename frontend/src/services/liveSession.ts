import type { LiveKitToken } from '../entities/live'

const PREFIX = 'learnclassroom_live'

function key(kind: string, slug: string): string {
  return `${PREFIX}_${kind}_${slug}`
}

export function publicLiveUrl(slug: string): string {
  return `${window.location.origin}/live/${slug}`
}

export function saveParticipantId(slug: string, participantId: string): void {
  sessionStorage.setItem(key('participant', slug), participantId)
}

export function readParticipantId(slug: string): string | null {
  return sessionStorage.getItem(key('participant', slug))
}

export function saveTicket(slug: string, ticket: string): void {
  sessionStorage.setItem(key('ticket', slug), ticket)
}

export function readTicket(slug: string): string | null {
  return sessionStorage.getItem(key('ticket', slug))
}

export function saveToken(slug: string, token: LiveKitToken): void {
  sessionStorage.setItem(key('token', slug), JSON.stringify(token))
}

export function readToken(slug: string): LiveKitToken | null {
  const raw = sessionStorage.getItem(key('token', slug))

  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as LiveKitToken

    if (!parsed?.token || !parsed?.serverUrl || !parsed?.roomName) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function clearLiveSession(slug: string): void {
  sessionStorage.removeItem(key('participant', slug))
  sessionStorage.removeItem(key('ticket', slug))
  sessionStorage.removeItem(key('token', slug))
}
