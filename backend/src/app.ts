
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import swaggerUi from 'swagger-ui-express'
import { env } from './config/env.js'
import { logger } from './config/logger.js'
import { openApiDocument } from './config/openapi.js'
import { initializeModels } from './database/models.js'
import { sequelize } from './database/sequelize.js'
import { errorHandler } from './middlewares/error-handler.js'
import { notFound } from './middlewares/not-found.js'
import { requestId } from './middlewares/request-id.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { demoRouter } from './modules/demo/demo.routes.js'
import { userRouter } from './modules/users/user.routes.js'
import { coursesRouter } from './modules/courses/course.routes.js'
import { learningPathsRouter } from './modules/learning-paths/learning-path.routes.js'
import { enrollmentsRouter } from './modules/enrollments/enrollment.routes.js'
import { livesRouter } from './modules/lives/live.routes.js'
import { exercisesRouter } from './modules/exercises/exercise.routes.js'
import { LiveKitService } from './modules/lives/livekit.service.js'
import { questionsRouter } from './modules/quizzes/question.routes.js'
import { quizzesRouter } from './modules/quizzes/quiz.routes.js'
import { asyncHandler } from './shared/async-handler.js'
import { sendSuccess } from './shared/api-response.js'

initializeModels()

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', env.TRUST_PROXY)
app.use(requestId)
app.use(pinoHttp({ logger }))
app.use(helmet())
const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((value) => value.trim().replace(/\/+$/, ''))
  .filter(Boolean)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        callback(null, true)
        return
      }
      logger.warn({ origin, allowedOrigins }, 'Origine refusée par CORS')
      callback(null, false)
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false }))

app.get('/api/health', (_request, response) =>
  sendSuccess(response, {
    status: 'ok',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  }),
)

app.get(
  '/api/health/database',
  asyncHandler(async (_request, response) => {
    await sequelize.authenticate()
    return sendSuccess(response, { status: 'ok', database: 'reachable' })
  }),
)

const livekit = new LiveKitService()

app.get(
  '/api/health/livekit',
  asyncHandler(async (_request, response) => {
    const configured = livekit.isConfigured()
    const check = configured
      ? await livekit.checkReachable()
      : { reachable: false, reason: 'configuration_incomplete' }

    return sendSuccess(response, {
      status: check.reachable ? 'ok' : 'degraded',
      livekit: {
        configured,
        reachable: check.reachable,
        url: livekit.getUrl(),
        reason: check.reason,
      },
    })
  }),
)

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument))
app.use('/api/auth', authRouter)
app.use('/api/users', userRouter)
app.use('/api/demo', demoRouter)
app.use('/api/courses', coursesRouter)
app.use('/api/learning-paths', learningPathsRouter)
app.use('/api/enrollments', enrollmentsRouter)
app.use('/api/lives', livesRouter)
app.use('/api/exercises', exercisesRouter)
app.use('/api/questions', questionsRouter)
app.use('/api/quizzes', quizzesRouter)

app.use(notFound)
app.use(errorHandler)
