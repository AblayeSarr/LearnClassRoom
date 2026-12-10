import {
  AuthAuditRepository,
  type IAuthAuditRepository,
} from '../auth/auth-audit.repository.js'
import type { UserRole } from '../users/user.model.js'
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'

import type { QuestionType } from './question.model.js'
import {
  QuestionRepository,
  type CreateQuestionRecord,
  type IQuestionRepository,
  type ListQuestionsInput,
  type UpdateQuestionRecord,
} from './question.repository.js'

export interface QuestionServiceDeps {
  questions?: IQuestionRepository
  audit?: IAuthAuditRepository
}

export class QuestionService {
  private readonly questions: IQuestionRepository
  private readonly audit: IAuthAuditRepository

  constructor(deps: QuestionServiceDeps = {}) {
    this.questions = deps.questions ?? new QuestionRepository()
    this.audit = deps.audit ?? new AuthAuditRepository()
  }

  async list(input: ListQuestionsInput) {
    const questions = await this.questions.findAll(input)
    return questions.map((question) => question.toSafeJSON())
  }

  async show(id: string) {
    const question = await this.questions.findById(id)
    if (!question) throw new NotFoundError('Question introuvable.')
    return question.toSafeJSON()
  }

  async create(actorId: string, _role: UserRole, input: CreateQuestionRecord) {
    assertValidQuestion(input.options, input.correctOptions, input.type)

    const created = await this.questions.create({ ...input, createdBy: actorId })

    await this.recordAudit(actorId, 'question.created', {
      question_id: created.id,
      technology: created.technology,
      skill: created.skill,
    })

    return created.toSafeJSON()
  }

  async update(
    actorId: string,
    role: UserRole,
    id: string,
    input: UpdateQuestionRecord,
  ) {
    const question = await this.requireQuestion(id)
    this.assertCanManage(question.createdBy, actorId, role)

    const options = input.options ?? question.options ?? []
    const correctOptions = input.correctOptions ?? question.correctOptions ?? []
    const type = input.type ?? question.type

    assertValidQuestion(options, correctOptions, type)

    const updated = await this.questions.update(id, input)
    if (!updated) throw new NotFoundError('Question introuvable.')

    await this.recordAudit(actorId, 'question.updated', {
      question_id: id,
      changes: input,
    })

    return updated.toSafeJSON()
  }

  async remove(actorId: string, role: UserRole, id: string) {
    const question = await this.requireQuestion(id)
    this.assertCanManage(question.createdBy, actorId, role)

    const deleted = await this.questions.delete(id)
    if (!deleted) throw new NotFoundError('Question introuvable.')

    await this.recordAudit(actorId, 'question.deleted', { question_id: id })

    return { message: 'Question supprimée.' }
  }

  private async requireQuestion(id: string) {
    const question = await this.questions.findById(id)
    if (!question) throw new NotFoundError('Question introuvable.')
    return question
  }

  private assertCanManage(
    createdBy: string | null,
    actorId: string,
    role: UserRole,
  ): void {
    if (role === 'admin') return
    if (role !== 'teacher' || createdBy !== actorId) {
      throw new ForbiddenError(
        'Vous ne pouvez modifier que vos propres questions.',
        undefined,
      )
    }
  }

  private async recordAudit(
    userId: string,
    eventType: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.audit.create({ userId, eventType, metadata })
    } catch {
      // Une erreur d'audit ne bloque pas l'opération principale.
    }
  }
}

export function assertValidQuestion(
  options: string[],
  correctOptions: number[],
  type: QuestionType = 'single',
): void {
  if (options.length < 2) {
    throw new BadRequestError('Au moins deux propositions sont requises.')
  }

  if (new Set(options).size !== options.length) {
    throw new BadRequestError('Les propositions doivent être uniques.')
  }

  if (correctOptions.length === 0) {
    throw new BadRequestError('Au moins une bonne réponse est requise.')
  }

  if (new Set(correctOptions).size !== correctOptions.length) {
    throw new BadRequestError('Les bonnes réponses doivent être uniques.')
  }

  if (correctOptions.some((index) => index < 0 || index >= options.length)) {
    throw new BadRequestError(
      'Une bonne réponse référence une proposition inexistante.',
    )
  }

  if (type === 'single' && correctOptions.length !== 1) {
    throw new BadRequestError(
      'Une question à choix unique doit avoir exactement une bonne réponse.',
    )
  }

  if (type === 'multiple' && correctOptions.length < 2) {
    throw new BadRequestError(
      'Une question à choix multiple doit avoir au moins deux bonnes réponses.',
    )
  }
}
