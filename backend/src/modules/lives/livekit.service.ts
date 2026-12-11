
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk'

import { env } from '../../config/env.js'
import { ServiceUnavailableError } from '../../shared/errors.js'

export class LiveKitService {
  private client: RoomServiceClient | null = null

  /**
   * Retourne le client LiveKit.
   * La configuration est vérifiée uniquement lorsque le service est utilisé.
   */
  private getClient(): RoomServiceClient {
    this.assertConfigured()

    if (!this.client) {
      this.client = new RoomServiceClient(
        env.LIVEKIT_URL!,
        env.LIVEKIT_API_KEY!,
        env.LIVEKIT_API_SECRET!,
      )
    }

    return this.client
  }

  /**
   * Indique si les trois variables LiveKit sont renseignées.
   */
  isConfigured(): boolean {
    return Boolean(
      env.LIVEKIT_URL &&
        env.LIVEKIT_API_KEY &&
        env.LIVEKIT_API_SECRET,
    )
  }

  getUrl(): string | null {
    return env.LIVEKIT_URL ?? null
  }

  /**
   * Vérifie que la configuration LiveKit est disponible.
   */
  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableError(
        'La configuration du service LiveKit est incomplète.',
      )
    }
  }

  /**
   * Vérifie que le serveur LiveKit répond (sans créer de salle).
   * Utilisé par le diagnostic de santé.
   */
  async checkReachable(
    timeoutMs = 5000,
  ): Promise<{ reachable: boolean; reason: string | null }> {
    if (!this.isConfigured()) {
      return { reachable: false, reason: 'configuration_incomplete' }
    }

    let timer: ReturnType<typeof setTimeout> | undefined

    try {
      const client = this.getClient()
      const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error('LiveKit timeout')),
          timeoutMs,
        )
      })

      await Promise.race([client.listRooms([]), timeout])

      return { reachable: true, reason: null }
    } catch (error) {
      return { reachable: false, reason: this.describeError(error) }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  /**
   * Message d'erreur nettoyé (sans exposer les secrets) pour le diagnostic.
   */
  private describeError(error: unknown): string {
    let message = ''

    if (error instanceof Error) {
      message = error.message
    } else if (typeof error === 'object' && error !== null) {
      const candidate = error as Record<string, unknown>
      message = String(
        candidate.message ??
          candidate.code ??
          candidate.status ??
          JSON.stringify(candidate),
      )
    } else {
      message = String(error)
    }

    for (const secret of [env.LIVEKIT_API_SECRET, env.LIVEKIT_API_KEY]) {
      if (secret) {
        message = message.split(secret).join('***')
      }
    }

    return (message.slice(0, 300) || 'unknown_error')
  }

  /**
   * Génère un JWT permettant à un participant de rejoindre une salle.
   *
   * Le participant peut :
   * - rejoindre uniquement la salle indiquée ;
   * - publier son audio et sa vidéo ;
   * - recevoir les flux des autres participants ;
   * - envoyer des données.
   *
   * Le JWT expire après 10 minutes.
   */
  async createParticipantToken(
    participantId: string,
    roomName: string,
  ): Promise<{
    token: string
    serverUrl: string
    roomName: string
  }> {
    this.assertConfigured()

    const {
      LIVEKIT_URL,
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
    } = env

    const accessToken = new AccessToken(
      LIVEKIT_API_KEY!,
      LIVEKIT_API_SECRET!,
      {
        identity: participantId,
        ttl: '10m',
      },
    )

    accessToken.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    })

    const token = await accessToken.toJwt()

    return {
      token,
      serverUrl: LIVEKIT_URL!,
      roomName,
    }
  }

  /**
   * Garantit l'existence d'une salle LiveKit pour un Live.
   *
   * Si la salle existe déjà, elle est réutilisée.
   * Sinon, une nouvelle salle est créée.
   */
  async ensureRoom(liveId: string) {
    const client = this.getClient()
    const roomName = `live-${liveId}`

    try {
      const existingRooms = await client.listRooms([roomName])

      const existingRoom = existingRooms.find(
        (room) => room.name === roomName,
      )

      if (existingRoom) {
        return existingRoom
      }

      try {
        return await client.createRoom({
          name: roomName,
          emptyTimeout: 300,
          departureTimeout: 30,
          maxParticipants: 100,
        })
      } catch {
        // Une autre requête a peut-être créé la salle simultanément.
        const roomsAfterCreation = await client.listRooms([
          roomName,
        ])

        const roomAfterCreation = roomsAfterCreation.find(
          (room) => room.name === roomName,
        )

        if (roomAfterCreation) {
          return roomAfterCreation
        }

        throw new ServiceUnavailableError(
          'Impossible de créer la salle LiveKit.',
        )
      }
    } catch (error) {
      if (error instanceof ServiceUnavailableError) {
        throw error
      }

      throw new ServiceUnavailableError(
        'Impossible de communiquer avec le serveur LiveKit.',
      )
    }
  }
}
