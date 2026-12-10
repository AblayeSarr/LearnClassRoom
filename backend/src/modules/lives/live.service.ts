
import { createHash, randomBytes } from 'node:crypto'

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors.js'

import type { UserRole } from '../users/user.model.js'
import { CourseRepository } from '../courses/course.repository.js'
import { EnrollmentRepository } from '../enrollments/enrollment.repository.js'

import {
  LiveRepository,
  type ILiveRepository,
  type ListEndedLivesInput,
  type LiveDateSort,
  type LiveDurationRange,
} from './live.repository.js'

import { LiveKitService } from './livekit.service.js'

import type { Live } from './live.model.js'
import type { LiveParticipant } from './live-participant.model.js'

const TICKET_TTL_MS = 5 * 60 * 1000

export interface CreateLiveInput {
  title: string
  courseId: string
  accessMode: 'enrolled_only' | 'public' | 'public_waiting_room'
  scheduledAt: string
  duration: number
}

export interface PublicJoinInput {
  name: string
  email: string
}

export interface LiveActor {
  id: string
  role: UserRole
}

export interface JoinLiveResult {
  participant: LiveParticipant
  ticket: string | null
}

export interface AdmitParticipantResult {
  participant: LiveParticipant
  ticket: string
}

export interface ParticipantTokenResult {
  token: string
  serverUrl: string
  roomName: string
}

export interface ParticipantStatusResult {
  participant: LiveParticipant
  live: Live
}

export interface EndedLivesQuery {
  page: number
  perPage: number
  search?: string
  duration?: LiveDurationRange
  sort?: LiveDateSort
}

export interface EndedLivesResult {
  lives: Live[]
  pagination: {
    page: number
    per_page: number
    total: number
    total_pages: number
  }
}

export interface EndedLiveDetailsResult {
  live: Live
  participants: LiveParticipant[]
}

interface GeneratedTicket {
  raw: string
  hash: string
  expiresAt: Date
}

export class LiveService {
  constructor(
    private readonly liveRepository: ILiveRepository =
      new LiveRepository(),
    private readonly courseRepository: CourseRepository =
      new CourseRepository(),
    private readonly enrollmentRepository: EnrollmentRepository =
      new EnrollmentRepository(),
    private readonly liveKitService: LiveKitService =
      new LiveKitService(),
  ) {}

  /**
   * Crée un Live.
   * Seul un enseignant propriétaire du cours peut le créer.
   */
  async create(
    input: CreateLiveInput,
    actor: LiveActor,
  ): Promise<Live> {
    if (actor.role !== 'teacher') {
      throw new ForbiddenError(
        'Seuls les enseignants peuvent créer un Live.',
      )
    }

    const course = await this.courseRepository.findById(
      input.courseId,
    )

    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    if (course.creatorId !== actor.id) {
      throw new ForbiddenError(
        'Vous ne pouvez créer un Live que pour votre propre cours.',
      )
    }

    const scheduledAt = new Date(input.scheduledAt)

    if (Number.isNaN(scheduledAt.getTime())) {
      throw new ConflictError('La date de programmation du Live est invalide.')
    }

    const slug = randomBytes(24).toString('hex')

    return this.liveRepository.create({
      title: input.title.trim(),
      courseId: input.courseId,
      teacherId: actor.id,
      accessMode: input.accessMode,
      scheduledAt,
      duration: input.duration,
      slug,
    })
  }

  /**
   * Démarre un Live et garantit l'existence de sa salle LiveKit.
   * Seul l'enseignant propriétaire peut démarrer son Live.
   *
   * Le changement de statut est atomique dans le repository :
   * deux requêtes simultanées ne peuvent pas démarrer deux fois
   * le même Live.
   */
  async start(
    liveId: string,
    actor: LiveActor,
  ): Promise<Live> {
    const live = await this.getOwnedLive(liveId, actor)

    if (live.status === 'ended') {
      throw new ConflictError(
        'Impossible de démarrer un Live déjà terminé.',
      )
    }

    // Si le Live est déjà actif, on vérifie que sa salle existe.
    if (live.status === 'live') {
      await this.liveKitService.ensureRoom(live.id)
      return live
    }

    // La salle doit exister avant de passer le Live au statut actif.
    await this.liveKitService.ensureRoom(live.id)

    const startedLive =
      await this.liveRepository.startIfScheduled(
        live.id,
        new Date(),
      )

    if (startedLive) {
      return startedLive
    }

    // Une autre requête a peut-être démarré le Live simultanément.
    const latestLive = await this.liveRepository.findById(
      live.id,
    )

    if (!latestLive) {
      throw new NotFoundError('Live introuvable.')
    }

    if (latestLive.status === 'live') {
      return latestLive
    }

    if (latestLive.status === 'ended') {
      throw new ConflictError(
        'Impossible de démarrer un Live déjà terminé.',
      )
    }

    throw new ConflictError(
      'Le Live n’a pas pu être démarré. Veuillez réessayer.',
    )
  }

  /**
   * Termine un Live démarré. Seul l'enseignant propriétaire peut agir.
   */
  async end(
    liveId: string,
    actor: LiveActor,
  ): Promise<Live> {
    const live = await this.getOwnedLive(liveId, actor)

    if (live.status === 'ended') {
      throw new ConflictError('Ce Live est déjà terminé.')
    }

    if (live.status !== 'live') {
      throw new ConflictError(
        'Le Live n’a pas encore démarré.',
      )
    }

    const endedLive = await this.liveRepository.updateStatus(
      live.id,
      'ended',
      new Date(),
    )

    if (!endedLive) {
      throw new NotFoundError('Live introuvable.')
    }

    return endedLive
  }

  /**
   * Retourne les informations publiques d'un Live à partir de son slug.
   */
  async getPublicLive(slug: string): Promise<Live> {
    const live = await this.liveRepository.findBySlug(slug)

    if (!live) {
      throw new NotFoundError('Live introuvable.')
    }

    return live
  }

  /**
   * Liste les Lives créés par l'enseignant connecté.
   */
  async listTeacherLives(actor: LiveActor): Promise<Live[]> {
    if (actor.role !== 'teacher') {
      throw new ForbiddenError(
        'Seuls les enseignants peuvent consulter leurs Lives.',
      )
    }

    return this.liveRepository.listByTeacher(actor.id)
  }

  /**
   * Liste les Lives des cours auxquels l'apprenant est inscrit.
   */
  async listLearnerLives(actor: LiveActor): Promise<Live[]> {
    if (actor.role !== 'learner') {
      throw new ForbiddenError(
        'Seuls les apprenants peuvent consulter ces Lives.',
      )
    }

    const enrollments =
      await this.enrollmentRepository.findByLearner(actor.id)

    const courseIds = [
      ...new Set(
        enrollments.map((enrollment) => enrollment.courseId),
      ),
    ]

    return this.liveRepository.listByCourseIds(courseIds)
  }

  /**
   * Liste les Lives terminés avec recherche, filtres et pagination.
   * L'administrateur voit tous les Lives, l'enseignant les siens et
   * l'apprenant ceux des cours auxquels il est inscrit.
   */
  async listEndedLives(
    actor: LiveActor,
    query: EndedLivesQuery,
  ): Promise<EndedLivesResult> {
    if (!['admin', 'teacher', 'learner'].includes(actor.role)) {
      throw new ForbiddenError(
        'Vous ne pouvez pas consulter les Lives terminés.',
      )
    }

    const input: ListEndedLivesInput = {
      page: query.page,
      perPage: query.perPage,
      search: query.search,
      duration: query.duration,
      sort: query.sort,
    }

    if (actor.role === 'teacher') {
      input.teacherId = actor.id
    }

    if (actor.role === 'learner') {
      const enrollments =
        await this.enrollmentRepository.findByLearner(actor.id)

      input.courseIds = [
        ...new Set(
          enrollments.map((enrollment) => enrollment.courseId),
        ),
      ]
    }

    const result = await this.liveRepository.listEnded(input)

    return {
      lives: result.rows,
      pagination: {
        page: query.page,
        per_page: query.perPage,
        total: result.count,
        total_pages: Math.ceil(result.count / query.perPage),
      },
    }
  }

  /**
   * Retourne le détail d'un Live terminé et la liste de ses participants.
   */
  async getEndedLiveDetails(
    liveId: string,
    actor: LiveActor,
  ): Promise<EndedLiveDetailsResult> {
    const live = await this.liveRepository.findDetailsById(liveId)

    if (!live || live.status !== 'ended') {
      throw new NotFoundError('Live terminé introuvable.')
    }

    if (actor.role === 'teacher' && live.teacherId !== actor.id) {
      throw new ForbiddenError(
        'Vous ne pouvez consulter que vos propres Lives.',
      )
    }

    if (actor.role === 'learner') {
      const enrollment =
        await this.enrollmentRepository.findByCourseAndLearner(
          live.courseId,
          actor.id,
        )

      if (!enrollment) {
        throw new ForbiddenError(
          'Vous devez être inscrit à ce cours pour consulter ce Live.',
        )
      }
    }

    if (!['admin', 'teacher', 'learner'].includes(actor.role)) {
      throw new ForbiddenError(
        'Vous ne pouvez pas consulter ce Live.',
      )
    }

    const participants = await this.liveRepository.listParticipants(
      liveId,
    )

    return { live, participants }
  }

  /**
   * Un invité rejoint un Live accessible par lien public.
   */
  async joinPublic(
    slug: string,
    input: PublicJoinInput,
  ): Promise<JoinLiveResult> {
    const live = await this.liveRepository.findBySlug(slug)

    if (!live) {
      throw new NotFoundError('Live introuvable.')
    }

    if (live.status === 'ended') {
      throw new ConflictError('Ce Live est terminé.')
    }

    if (live.accessMode === 'enrolled_only') {
      throw new ForbiddenError(
        'Ce Live est réservé aux apprenants inscrits au cours.',
      )
    }

    const isWaitingRoom =
      live.accessMode === 'public_waiting_room'

    const guestEmail = input.email.trim().toLowerCase()

    const existingParticipant =
      await this.liveRepository.findParticipantByGuestEmail(
        live.id,
        guestEmail,
      )

    if (existingParticipant) {
      if (existingParticipant.status === 'rejected') {
        throw new ForbiddenError(
          'Votre demande d’accès à ce Live a été refusée.',
        )
      }

      if (isWaitingRoom) {
        return {
          participant: existingParticipant,
          ticket: null,
        }
      }

      const ticket = await this.generateTicket(
        existingParticipant.id,
      )

      return {
        participant: existingParticipant,
        ticket,
      }
    }

    const participant =
      await this.liveRepository.createParticipant({
        liveId: live.id,
        guestName: input.name.trim(),
        guestEmail,
        status: isWaitingRoom ? 'waiting' : 'admitted',
      })

    if (isWaitingRoom) {
      return {
        participant,
        ticket: null,
      }
    }

    const ticket = await this.generateTicket(participant.id)

    return {
      participant,
      ticket,
    }
  }

  /**
   * Permet à un apprenant inscrit d'accéder
   * à un Live réservé aux inscrits.
   */
  async joinAsLearner(
    liveId: string,
    actor: LiveActor,
  ): Promise<JoinLiveResult> {
    if (actor.role !== 'learner') {
      throw new ForbiddenError(
        'Seuls les apprenants peuvent utiliser cet accès.',
      )
    }

    const live = await this.liveRepository.findById(liveId)

    if (!live) {
      throw new NotFoundError('Live introuvable.')
    }

    if (live.status === 'ended') {
      throw new ConflictError('Ce Live est terminé.')
    }

    if (live.accessMode !== 'enrolled_only') {
      throw new ForbiddenError(
        'Ce Live ne possède pas un accès réservé aux inscrits.',
      )
    }

    const enrollment =
      await this.enrollmentRepository.findByCourseAndLearner(
        live.courseId,
        actor.id,
      )

    if (!enrollment) {
      throw new ForbiddenError(
        'Vous devez être inscrit à ce cours pour rejoindre ce Live.',
      )
    }

    const existingParticipant =
      await this.liveRepository.findParticipantByUser(
        live.id,
        actor.id,
      )

    const participant =
      existingParticipant ??
      (await this.liveRepository.createParticipant({
        liveId: live.id,
        userId: actor.id,
        status: 'admitted',
      }))

    const ticket = await this.generateTicket(participant.id)

    return {
      participant,
      ticket,
    }
  }

  /**
   * Retourne le statut d'un participant à partir de son identifiant.
   *
   * L'identifiant opaque du participant est remis à l'invité lors de
   * sa demande d'accès et lui sert de preuve pour suivre sa demande.
   */
  async getParticipantStatus(
    participantId: string,
  ): Promise<ParticipantStatusResult> {
    const participant =
      await this.liveRepository.findParticipantByIdOnly(
        participantId,
      )

    if (!participant) {
      throw new NotFoundError('Participant introuvable.')
    }

    const live = await this.liveRepository.findById(
      participant.liveId,
    )

    if (!live) {
      throw new NotFoundError('Live introuvable.')
    }

    return { participant, live }
  }

  /**
   * Délivre un ticket à un participant déjà admis depuis la salle
   * d'attente. Le ticket n'est généré qu'une fois le Live démarré.
   */
  async issueWaitingRoomTicket(
    participantId: string,
  ): Promise<AdmitParticipantResult> {
    const { participant, live } =
      await this.getParticipantStatus(participantId)

    if (live.status === 'ended') {
      throw new ConflictError('Ce Live est terminé.')
    }

    if (participant.status === 'rejected') {
      throw new ForbiddenError(
        'Votre demande d’accès à ce Live a été refusée.',
      )
    }

    if (participant.status !== 'admitted') {
      throw new ConflictError(
        'Votre demande est toujours en attente de validation.',
      )
    }

    if (live.status !== 'live') {
      throw new ConflictError(
        'Le Live n’a pas encore démarré.',
      )
    }

    const ticket = await this.generateTicket(participant.id)

    return { participant, ticket }
  }

  /**
   * Génère le JWT LiveKit de l'enseignant propriétaire d'un Live actif.
   */
  async createTeacherToken(
    liveId: string,
    actor: LiveActor,
  ): Promise<ParticipantTokenResult> {
    this.liveKitService.assertConfigured()

    const live = await this.getOwnedLive(liveId, actor)

    if (live.status === 'ended') {
      throw new ConflictError('Ce Live est terminé.')
    }

    if (live.status !== 'live') {
      throw new ConflictError(
        'Le Live doit être démarré avant d’y accéder.',
      )
    }

    await this.liveKitService.ensureRoom(live.id)

    return this.liveKitService.createParticipantToken(
      `teacher-${live.teacherId}`,
      `live-${live.id}`,
    )
  }

  /**
   * Retourne les demandes en attente.
   */
  async listWaitingParticipants(
    liveId: string,
    actor: LiveActor,
  ): Promise<LiveParticipant[]> {
    await this.getOwnedLive(liveId, actor)

    return this.liveRepository.listParticipants(
      liveId,
      'waiting',
    )
  }

  /**
   * Accepte atomiquement un participant en attente.
   * Le ticket et le changement de statut sont enregistrés
   * dans une seule opération conditionnelle.
   */
  async admitParticipant(
    liveId: string,
    participantId: string,
    actor: LiveActor,
  ): Promise<AdmitParticipantResult> {
    const live = await this.getOwnedLive(liveId, actor)

    if (live.accessMode !== 'public_waiting_room') {
      throw new ConflictError(
        'Ce Live ne possède pas de salle d’attente.',
      )
    }

    const participant =
      await this.liveRepository.findParticipantById(
        liveId,
        participantId,
      )

    if (!participant) {
      throw new NotFoundError('Participant introuvable.')
    }

    if (participant.status !== 'waiting') {
      throw new ConflictError(
        'Ce participant ne possède plus une demande en attente.',
      )
    }

    const generatedTicket = this.createTicket()

    const updatedParticipant =
      await this.liveRepository.transitionParticipantStatus(
        liveId,
        participantId,
        'waiting',
        'admitted',
        {
          hash: generatedTicket.hash,
          expiresAt: generatedTicket.expiresAt,
        },
      )

    if (!updatedParticipant) {
      throw new ConflictError(
        'Cette demande a déjà été traitée.',
      )
    }

    return {
      participant: updatedParticipant,
      ticket: generatedTicket.raw,
    }
  }

  /**
   * Refuse atomiquement une demande d'accès.
   */
  async rejectParticipant(
    liveId: string,
    participantId: string,
    actor: LiveActor,
  ): Promise<LiveParticipant> {
    const live = await this.getOwnedLive(liveId, actor)

    if (live.accessMode !== 'public_waiting_room') {
      throw new ConflictError(
        'Ce Live ne possède pas de salle d’attente.',
      )
    }

    const participant =
      await this.liveRepository.findParticipantById(
        liveId,
        participantId,
      )

    if (!participant) {
      throw new NotFoundError('Participant introuvable.')
    }

    if (participant.status !== 'waiting') {
      throw new ConflictError(
        'Seuls les participants en attente peuvent être refusés.',
      )
    }

    const updatedParticipant =
      await this.liveRepository.transitionParticipantStatus(
        liveId,
        participantId,
        'waiting',
        'rejected',
      )

    if (!updatedParticipant) {
      throw new ConflictError(
        'Cette demande a déjà été traitée.',
      )
    }

    return updatedParticipant
  }

  /**
   * Vérifie et consomme un ticket temporaire.
   * Le dépôt vérifie également que le Live est actif.
   */
  async consumeParticipantTicket(
    ticket: string,
  ): Promise<LiveParticipant> {
    if (!ticket || typeof ticket !== 'string') {
      throw new UnauthorizedError('Ticket invalide.')
    }

    const ticketHash = this.hashTicket(ticket)

    const participant =
      await this.liveRepository.consumeTicket(
        ticketHash,
        new Date(),
      )

    if (!participant) {
      throw new UnauthorizedError(
        'Ticket invalide, expiré, déjà utilisé ou Live inactif.',
      )
    }

    return participant
  }

  /**
   * Vérifie le ticket puis génère le JWT LiveKit du participant.
   *
   * La configuration LiveKit est vérifiée AVANT la consommation
   * du ticket afin de ne pas le perdre si le service est indisponible.
   */
  async createParticipantToken(
    ticket: string,
  ): Promise<ParticipantTokenResult> {
    this.liveKitService.assertConfigured()

    const participant =
      await this.consumeParticipantTicket(ticket)

    const roomName = `live-${participant.liveId}`

    return this.liveKitService.createParticipantToken(
      participant.id,
      roomName,
    )
  }

  /**
   * Vérifie que l'acteur est l'enseignant propriétaire du Live.
   */
  private async getOwnedLive(
    liveId: string,
    actor: LiveActor,
  ): Promise<Live> {
    if (actor.role !== 'teacher') {
      throw new ForbiddenError(
        'Seul l’enseignant peut gérer ce Live.',
      )
    }

    const live = await this.liveRepository.findById(liveId)

    if (!live) {
      throw new NotFoundError('Live introuvable.')
    }

    if (live.teacherId !== actor.id) {
      throw new ForbiddenError(
        'Vous ne pouvez pas gérer le Live d’un autre enseignant.',
      )
    }

    return live
  }

  /**
   * Génère un ticket aléatoire et conserve uniquement son empreinte.
   */
  private createTicket(): GeneratedTicket {
    const raw = randomBytes(32).toString('hex')

    return {
      raw,
      hash: this.hashTicket(raw),
      expiresAt: new Date(Date.now() + TICKET_TTL_MS),
    }
  }

  private async generateTicket(
    participantId: string,
  ): Promise<string> {
    const generated = this.createTicket()

    const participant = await this.liveRepository.issueTicket(
      participantId,
      generated.hash,
      generated.expiresAt,
    )

    if (!participant) {
      throw new NotFoundError('Participant introuvable.')
    }

    return generated.raw
  }

  private hashTicket(ticket: string): string {
    return createHash('sha256')
      .update(ticket)
      .digest('hex')
  }
}
