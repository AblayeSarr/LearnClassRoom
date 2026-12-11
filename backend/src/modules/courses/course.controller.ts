import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { CourseService } from './course.service.js'
import type {
  CourseStatus,
  CourseLevel,
  CourseTrack,
  CourseDomain,
} from './course.model.js'

import type {
  CreateCourseInput,
  UpdateCourseInput,
  CreateModuleInput,
  UpdateModuleInput,
  CreateLessonInput,
  UpdateLessonInput,
} from './course.schema.js'

const service = new CourseService()

export const CourseController = {
  // Catalogue public : uniquement les cours publiés.
  async index(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      status?: CourseStatus
      level?: CourseLevel
      track?: CourseTrack
      technology?: string
      domain?: CourseDomain
    }

    return sendSuccess(
      response,
      await service.listPublic({
        page: query.page,
        perPage: query.per_page,
        search: query.search,
        status: query.status,
        level: query.level,
        track: query.track,
        technology: query.technology,
        domain: query.domain,
      }),
    )
  },

  // Liste des cours dans l'espace de gestion.
  async managedIndex(request: Request, response: Response) {
    const query = request.validated?.query as {
      page: number
      per_page: number
      search?: string
      status?: CourseStatus
      level?: CourseLevel
      track?: CourseTrack
      technology?: string
      domain?: CourseDomain
    }

    return sendSuccess(
      response,
      await service.listManaged(
        request.auth!.userId,
        request.auth!.role,
        {
          page: query.page,
          perPage: query.per_page,
          search: query.search,
          status: query.status,
          level: query.level,
          track: query.track,
          technology: query.technology,
          domain: query.domain,
        },
      ),
    )
  },

  // Détail d'un cours dans l'espace de gestion.
  async managedShow(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }

    return sendSuccess(
      response,
      await service.showManaged(
        request.auth!.userId,
        request.auth!.role,
        id,
      ),
    )
  },

  async create(request: Request, response: Response) {
    const input = request.validated?.body as CreateCourseInput

    return sendSuccess(
      response,
      await service.create(request.auth!.userId, input),
      201,
    )
  },

  // Détail public : uniquement si le cours est publié.
  async show(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }

    return sendSuccess(
      response,
      await service.showPublic(id),
    )
  },

  async update(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as UpdateCourseInput

    return sendSuccess(
      response,
      await service.update(
        request.auth!.userId,
        request.auth!.role,
        id,
        input,
      ),
    )
  },

  async publish(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }

    return sendSuccess(
      response,
      await service.publish(
        request.auth!.userId,
        request.auth!.role,
        id,
      ),
    )
  },

  async archive(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }

    return sendSuccess(
      response,
      await service.archive(
        request.auth!.userId,
        request.auth!.role,
        id,
      ),
    )
  },

  async destroy(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }

    return sendSuccess(
      response,
      await service.remove(
        request.auth!.userId,
        request.auth!.role,
        id,
      ),
    )
  },

  async addModule(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as CreateModuleInput

    return sendSuccess(
      response,
      await service.addModule(
        request.auth!.userId,
        request.auth!.role,
        id,
        input.title,
        input.description,
        input.position,
      ),
      201,
    )
  },

  async updateModule(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as {
      moduleId: string
    }

    const input = request.validated?.body as UpdateModuleInput

    return sendSuccess(
      response,
      await service.updateModule(
        request.auth!.userId,
        request.auth!.role,
        moduleId,
        input,
      ),
    )
  },

  async deleteModule(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as {
      moduleId: string
    }

    return sendSuccess(
      response,
      await service.deleteModule(
        request.auth!.userId,
        request.auth!.role,
        moduleId,
      ),
    )
  },

  async addLesson(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as {
      moduleId: string
    }

    const input = request.validated?.body as CreateLessonInput

    return sendSuccess(
      response,
      await service.addLesson(
        request.auth!.userId,
        request.auth!.role,
        moduleId,
        input.title,
        input.content,
        input.position,
      ),
      201,
    )
  },

  async updateLesson(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as {
      lessonId: string
    }

    const input = request.validated?.body as UpdateLessonInput

    return sendSuccess(
      response,
      await service.updateLesson(
        request.auth!.userId,
        request.auth!.role,
        lessonId,
        {
          title: input.title,
          content: input.content,
          position: input.position,
        },
      ),
    )
  },

  async deleteLesson(request: Request, response: Response) {
    const { lessonId } = request.validated?.params as {
      lessonId: string
    }

    return sendSuccess(
      response,
      await service.deleteLesson(
        request.auth!.userId,
        request.auth!.role,
        lessonId,
      ),
    )
  },
}
