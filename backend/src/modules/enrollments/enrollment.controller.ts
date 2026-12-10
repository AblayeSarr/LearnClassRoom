
import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { EnrollmentService } from './enrollment.service.js'

const service = new EnrollmentService()

export const EnrollmentController = {
  async enroll(request: Request, response: Response) {
    const { courseId } = request.validated?.params as {
      courseId: string
    }

    return sendSuccess(
      response,
      await service.enroll(courseId, request.auth!.userId),
      201,
    )
  },

  async enrollByStaff(request: Request, response: Response) {
    const { courseId } = request.validated?.params as {
      courseId: string
    }

    const { learnerId } = request.validated?.body as {
      learnerId: string
    }

    return sendSuccess(
      response,
      await service.enrollByStaff(
        request.auth!.userId,
        request.auth!.role,
        courseId,
        learnerId,
      ),
      201,
    )
  },

  async getCourseEnrollments(request: Request, response: Response) {
    const { courseId } = request.validated?.params as {
      courseId: string
    }

    const { page, per_page, search, progress } =
      request.validated?.query as {
        page: number
        per_page: number
        search?: string
        progress?: 'completed' | 'in_progress'
      }

    const enrollments = await service.getCourseEnrollments(
      request.auth!.userId,
      request.auth!.role,
      courseId,
      page,
      per_page,
      search,
      progress,
    )

    return sendSuccess(response, enrollments)
  },

  async getMyEnrollments(request: Request, response: Response) {
    const enrollments = await service.getMyEnrollments(
      request.auth!.userId,
    )

    return sendSuccess(response, enrollments)
  },

  async updateLessonProgress(request: Request, response: Response) {
    const { enrollmentId, lessonId } = request.validated?.params as {
      enrollmentId: string
      lessonId: string
    }

    const progress = await service.updateLessonProgress(
      request.auth!.userId,
      enrollmentId,
      lessonId,
    )

    return sendSuccess(response, progress)
  },
}
