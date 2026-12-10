
import { Router } from 'express'

import { authenticate, authorize } from '../../middlewares/authenticate.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'

import { LiveController } from './live.controller.js'

import {
  createLiveSchema,
  listEndedLivesSchema,
  liveIdParamsSchema,
  participantParamsSchema,
  participantTokenBodySchema,
  publicJoinBodySchema,
  publicJoinParamsSchema,
  publicParticipantParamsSchema,
  sessionIdParamsSchema,
} from './live.schema.js'

export const livesRouter = Router()

// Statut d'un invité en salle d'attente
livesRouter.get(
  '/public/participants/:participantId/status',
  validateParams(publicParticipantParamsSchema),
  asyncHandler(LiveController.getParticipantStatus),
)

// Délivrance d'un ticket après admission dans la salle d'attente
livesRouter.post(
  '/public/participants/:participantId/ticket',
  validateParams(publicParticipantParamsSchema),
  asyncHandler(LiveController.issueParticipantTicket),
)

// Informations publiques d'un Live
livesRouter.get(
  '/public/:slug',
  validateParams(publicJoinParamsSchema),
  asyncHandler(LiveController.getPublic),
)

// Connexion publique des invités
livesRouter.post(
  '/public/:slug/join',
  validateParams(publicJoinParamsSchema),
  validateBody(publicJoinBodySchema),
  asyncHandler(LiveController.joinPublic),
)

// Liste des Lives de l'enseignant connecté
livesRouter.get(
  '/',
  authenticate,
  authorize('teacher'),
  asyncHandler(LiveController.listMine),
)

// Liste des Lives des cours suivis par l'apprenant connecté
livesRouter.get(
  '/learner',
  authenticate,
  authorize('learner'),
  asyncHandler(LiveController.listLearner),
)

// Lives terminés : enseignant, apprenant ou administrateur
livesRouter.get(
  '/ended',
  authenticate,
  authorize('teacher', 'learner', 'admin'),
  validateQuery(listEndedLivesSchema),
  asyncHandler(LiveController.listEnded),
)

// Détail d'un Live terminé et de ses participants
livesRouter.get(
  '/ended/:liveId',
  authenticate,
  authorize('teacher', 'learner', 'admin'),
  validateParams(liveIdParamsSchema),
  asyncHandler(LiveController.getEndedDetails),
)

// Fin d'un Live : enseignant propriétaire uniquement
livesRouter.post(
  '/:liveId/end',
  authenticate,
  authorize('teacher'),
  validateParams(liveIdParamsSchema),
  asyncHandler(LiveController.end),
)

// JWT LiveKit de l'enseignant propriétaire
livesRouter.post(
  '/:liveId/teacher-token',
  authenticate,
  authorize('teacher'),
  validateParams(liveIdParamsSchema),
  asyncHandler(LiveController.createTeacherToken),
)

// Création d'un live : enseignant uniquement
livesRouter.post(
  '/',
  authenticate,
  authorize('teacher'),
  validateBody(createLiveSchema),
  asyncHandler(LiveController.create),
)

// Génération du JWT LiveKit à partir d'un ticket
// Route publique : invités et apprenants
livesRouter.post(
  '/participant/token',
  validateBody(participantTokenBodySchema),
  asyncHandler(LiveController.createParticipantToken),
)

// Démarrage d'un live : enseignant uniquement
livesRouter.post(
  '/:sessionId/start',
  authenticate,
  authorize('teacher'),
  validateParams(sessionIdParamsSchema),
  asyncHandler(LiveController.start),
)

// Participation d'un apprenant inscrit
livesRouter.post(
  '/:liveId/join',
  authenticate,
  authorize('learner'),
  validateParams(liveIdParamsSchema),
  asyncHandler(LiveController.joinAsLearner),
)

// Liste des participants en attente
livesRouter.get(
  '/:liveId/participants',
  authenticate,
  authorize('teacher'),
  validateParams(liveIdParamsSchema),
  asyncHandler(LiveController.listWaitingParticipants),
)

// Admission d'un participant
livesRouter.post(
  '/:liveId/participants/:participantId/admit',
  authenticate,
  authorize('teacher'),
  validateParams(participantParamsSchema),
  asyncHandler(LiveController.admitParticipant),
)

// Refus d'un participant
livesRouter.post(
  '/:liveId/participants/:participantId/reject',
  authenticate,
  authorize('teacher'),
  validateParams(participantParamsSchema),
  asyncHandler(LiveController.rejectParticipant),
)
