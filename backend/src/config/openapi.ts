
const json = (schema: unknown) => ({
  content: { 'application/json': { schema } },
})

const body = (schema: string) => ({
  required: true,
  ...json({ $ref: `#/components/schemas/${schema}` }),
})

const error = (description: string) => ({
  description,
  ...json({ $ref: '#/components/schemas/ApiError' }),
})

const secured = { security: [{ bearerAuth: [] }] }

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Cours-Alygne — Auth API',
    version: '1.0.0',
    description:
      'Socle pédagogique complet : comptes, JWT, sessions, vérification email, récupération du mot de passe et RBAC.',
  },
  servers: [
    {
      url: '/api',
      description: 'API',
    },
  ],
  tags: [
    { name: 'System' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Sessions' },
    { name: 'Users administration' },
    { name: 'Authorization demos' },
    { name: 'Courses' },
    {
      name: 'Learning paths',
      description:
        'Parcours métiers (Frontend, Backend, Full Stack) et formations recommandées',
    },
    {
      name: 'Enrollments',
      description: 'Inscriptions et progression',
    },
    {
      name: 'Lives',
      description:
        'Création des lives, accès des participants et gestion de la salle d’attente',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiError: {
        type: 'object',
        required: ['success', 'error', 'request_id'],
        properties: {
          success: { type: 'boolean', const: false },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: {
                type: 'string',
                example: 'VALIDATION_ERROR',
              },
              message: { type: 'string' },
              details: {},
            },
          },
          request_id: { type: 'string', format: 'uuid' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: {
            type: 'string',
            enum: ['admin', 'teacher', 'learner'],
          },
          is_active: { type: 'boolean' },
          email_verified: { type: 'boolean' },
          email_verified_at: {
            type: ['string', 'null'],
            format: 'date-time',
          },
          last_login_at: {
            type: ['string', 'null'],
            format: 'date-time',
          },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      TokenPair: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          refresh_token: { type: 'string' },
          token_type: { type: 'string', const: 'Bearer' },
          expires_in: { type: 'integer', example: 900 },
          session_id: { type: 'string', format: 'uuid' },
        },
      },
      Session: {
        type: 'object',
        properties: {
          session_id: { type: 'string', format: 'uuid' },
          ip_address: { type: ['string', 'null'] },
          user_agent: { type: ['string', 'null'] },
          last_used_at: { type: 'string', format: 'date-time' },
          expires_at: { type: 'string', format: 'date-time' },
          is_current: { type: 'boolean' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: [
          'name',
          'email',
          'password',
          'password_confirmation',
        ],
        properties: {
          name: {
            type: 'string',
            example: 'Awa Ndiaye',
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'awa@example.com',
          },
          password: {
            type: 'string',
            format: 'password',
            example: 'Secret123!',
          },
          password_confirmation: {
            type: 'string',
            format: 'password',
            example: 'Secret123!',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refresh_token'],
        properties: {
          refresh_token: { type: 'string' },
        },
      },
      ForgotPasswordInput: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
        },
      },
      ResetPasswordInput: {
        type: 'object',
        required: ['token', 'password', 'password_confirmation'],
        properties: {
          token: { type: 'string' },
          password: { type: 'string', format: 'password' },
          password_confirmation: {
            type: 'string',
            format: 'password',
          },
        },
      },
      VerifyEmailInput: {
        type: 'object',
        required: ['token'],
        properties: {
          token: { type: 'string' },
        },
      },
      UpdateProfileInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string' },
        },
      },
      ChangePasswordInput: {
        type: 'object',
        required: [
          'current_password',
          'password',
          'password_confirmation',
        ],
        properties: {
          current_password: {
            type: 'string',
            format: 'password',
          },
          password: {
            type: 'string',
            format: 'password',
          },
          password_confirmation: {
            type: 'string',
            format: 'password',
          },
        },
      },
      ChangeEmailInput: {
        type: 'object',
        required: ['email', 'current_password'],
        properties: {
          email: { type: 'string', format: 'email' },
          current_password: {
            type: 'string',
            format: 'password',
          },
        },
      },
      DeactivateAccountInput: {
        type: 'object',
        required: ['current_password', 'confirmation'],
        properties: {
          current_password: {
            type: 'string',
            format: 'password',
          },
          confirmation: {
            type: 'string',
            const: 'DESACTIVER',
          },
        },
      },
      UpdateUserRoleInput: {
        type: 'object',
        required: ['role'],
        properties: {
          role: {
            type: 'string',
            enum: ['admin', 'teacher', 'learner'],
          },
        },
      },
      UpdateUserActiveInput: {
        type: 'object',
        required: ['is_active'],
        properties: {
          is_active: { type: 'boolean' },
        },
      },
      CreateUserInput: {
        allOf: [
          { $ref: '#/components/schemas/RegisterInput' },
          {
            type: 'object',
            required: ['role'],
            properties: {
              role: {
                type: 'string',
                enum: ['admin', 'teacher', 'learner'],
              },
              is_active: {
                type: 'boolean',
                default: true,
              },
              email_verified: {
                type: 'boolean',
                default: false,
              },
            },
          },
        ],
      },
      Course: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: {
            type: ['string', 'null'],
          },
          status: {
            type: 'string',
            enum: ['draft', 'published', 'archived'],
          },
          publishedAt: {
            type: ['string', 'null'],
            format: 'date-time',
          },
          creatorId: {
            type: ['string', 'null'],
            format: 'uuid',
          },
          technologies: {
            type: 'array',
            items: { type: 'string' },
            example: ['React', 'TypeScript'],
          },
          skills: {
            type: 'array',
            items: { type: 'string' },
          },
          objectives: {
            type: 'array',
            items: { type: 'string' },
          },
          prerequisites: {
            type: 'array',
            items: { type: 'string' },
          },
          learning_paths: {
            type: 'array',
            items: { $ref: '#/components/schemas/LearningPathSummary' },
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      LearningPathSummary: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          slug: {
            type: 'string',
            enum: ['frontend', 'backend', 'fullstack', 'mobile'],
          },
          title: { type: 'string' },
        },
      },
      LearningPathCourse: {
        allOf: [
          { $ref: '#/components/schemas/Course' },
          {
            type: 'object',
            properties: {
              position: { type: 'integer', minimum: 1 },
              is_required: { type: 'boolean' },
            },
          },
        ],
      },
      LearningPath: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          slug: {
            type: 'string',
            enum: ['frontend', 'backend', 'fullstack', 'mobile'],
          },
          title: { type: 'string' },
          description: { type: ['string', 'null'] },
          technologies: {
            type: 'array',
            items: { type: 'string' },
          },
          skills: {
            type: 'array',
            items: { type: 'string' },
          },
          objectives: {
            type: 'array',
            items: { type: 'string' },
          },
          prerequisites: {
            type: 'array',
            items: { type: 'string' },
          },
          position: { type: 'integer', minimum: 1 },
          courses: {
            type: 'array',
            items: { $ref: '#/components/schemas/LearningPathCourse' },
          },
          created_at: {
            type: 'string',
            format: 'date-time',
          },
          updated_at: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      CreateCourseInput: {
        type: 'object',
        required: ['title'],
        description:
          'Le parcours de la formation (frontend, backend, fullstack, mobile) est détecté automatiquement à partir du titre, de la description et des technologies. Fullstack regroupe les formations frontend et backend.',
        properties: {
          title: {
            type: 'string',
            example: 'Introduction à TypeScript',
          },
          description: { type: 'string' },
          status: {
            type: 'string',
            enum: ['draft', 'published', 'archived'],
            default: 'draft',
          },
          technologies: {
            type: 'array',
            items: { type: 'string' },
          },
          skills: {
            type: 'array',
            items: { type: 'string' },
          },
          objectives: {
            type: 'array',
            items: { type: 'string' },
          },
          prerequisites: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
      UpdateCourseInput: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          status: {
            type: 'string',
            enum: ['draft', 'published', 'archived'],
          },
          technologies: {
            type: ['array', 'null'],
            items: { type: 'string' },
          },
          skills: {
            type: ['array', 'null'],
            items: { type: 'string' },
          },
          objectives: {
            type: ['array', 'null'],
            items: { type: 'string' },
          },
          prerequisites: {
            type: ['array', 'null'],
            items: { type: 'string' },
          },
        },
      },
      EnrollLearnerInput: {
        type: 'object',
        required: ['learnerId'],
        properties: {
          learnerId: {
            type: 'string',
            format: 'uuid',
            description: 'Identifiant UUID de l’apprenant à inscrire',
          },
        },
      },
      CourseModule: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          courseId: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          position: { type: 'integer' },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      CreateCourseModuleInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: {
            type: 'string',
            example: 'Introduction',
          },
          position: {
            type: 'integer',
            default: 0,
          },
        },
      },
      Lesson: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          moduleId: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          content: { type: ['string', 'null'] },
          position: { type: 'integer' },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
          },
          deletedAt: {
            type: ['string', 'null'],
            format: 'date-time',
          },
        },
      },
      CreateLessonInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: {
            type: 'string',
            example: 'Les bases de TypeScript',
          },
          content: { type: ['string', 'null'] },
          position: {
            type: 'integer',
            default: 0,
          },
        },
      },
      UpdateModuleInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: {
            type: 'string',
            minLength: 2,
            maxLength: 200,
          },
          position: {
            type: 'integer',
            minimum: 0,
          },
        },
      },
      UpdateLessonInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: {
            type: 'string',
            minLength: 2,
            maxLength: 200,
          },
          content: {
            type: ['string', 'null'],
            maxLength: 10000,
          },
          position: {
            type: 'integer',
            minimum: 0,
          },
        },
      },

      // Schémas du module Lives
      Live: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          course_id: { type: 'string', format: 'uuid' },
          teacher_id: { type: 'string', format: 'uuid' },
          access_mode: {
            type: 'string',
            enum: [
              'enrolled_only',
              'public',
              'public_waiting_room',
            ],
          },
          status: {
            type: 'string',
            enum: ['scheduled', 'live', 'ended'],
          },
          slug: { type: 'string' },
          started_at: {
            type: ['string', 'null'],
            format: 'date-time',
          },
          ended_at: {
            type: ['string', 'null'],
            format: 'date-time',
          },
          created_at: {
            type: 'string',
            format: 'date-time',
          },
          updated_at: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      LiveParticipant: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          live_id: { type: 'string', format: 'uuid' },
          user_id: {
            type: ['string', 'null'],
            format: 'uuid',
          },
          guest_name: { type: ['string', 'null'] },
          guest_email: {
            type: ['string', 'null'],
            format: 'email',
          },
          status: {
            type: 'string',
            enum: ['waiting', 'admitted', 'rejected'],
          },
          created_at: {
            type: 'string',
            format: 'date-time',
          },
          updated_at: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      CreateLiveInput: {
        type: 'object',
        required: ['title', 'courseId', 'accessMode', 'scheduledAt', 'duration'],
        properties: {
          title: {
            type: 'string',
            minLength: 1,
            maxLength: 150,
            example: 'Cours en direct : Introduction à TypeScript',
          },
          courseId: {
            type: 'string',
            format: 'uuid',
          },
          accessMode: {
            type: 'string',
            enum: [
              'enrolled_only',
              'public',
              'public_waiting_room',
            ],
          },
          scheduledAt: {
            type: 'string',
            format: 'date-time',
            example: '2026-12-08T14:00:00.000Z',
          },
          duration: {
            type: 'integer',
            minimum: 5,
            maximum: 480,
            description: 'Durée prévue en minutes',
            example: 60,
          },
        },
      },
      PublicJoinInput: {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: {
            type: 'string',
            minLength: 2,
            maxLength: 150,
            example: 'Awa Ndiaye',
          },
          email: {
            type: 'string',
            format: 'email',
            maxLength: 254,
            example: 'awa@example.com',
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        operationId: 'health',
        summary: 'Vérifie le processus HTTP',
        responses: {
          '200': { description: 'API disponible' },
        },
      },
    },
    '/health/database': {
      get: {
        tags: ['System'],
        operationId: 'databaseHealth',
        summary: 'Vérifie la connexion MySQL',
        responses: {
          '200': { description: 'MySQL disponible' },
          '500': error('MySQL indisponible'),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        operationId: 'register',
        summary: 'Crée un compte apprenant et une première session',
        requestBody: body('RegisterInput'),
        responses: {
          '201': { description: 'Compte créé' },
          '400': error('Données invalides'),
          '409': error('Email déjà utilisé'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        operationId: 'login',
        summary: 'Ouvre une session',
        requestBody: body('LoginInput'),
        responses: {
          '200': { description: 'Utilisateur et paire de jetons' },
          '401': error('Identifiants invalides'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Authentication'],
        operationId: 'refresh',
        summary: 'Effectue la rotation du refresh token',
        requestBody: body('RefreshInput'),
        responses: {
          '200': { description: 'Nouvelle paire de jetons' },
          '401': error('Jeton invalide, expiré ou réutilisé'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Authentication'],
        operationId: 'logout',
        summary: 'Révoque la session du refresh token',
        requestBody: body('RefreshInput'),
        responses: {
          '200': { description: 'Déconnexion idempotente' },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'forgotPassword',
        summary: 'Demande un lien sans révéler si le compte existe',
        requestBody: body('ForgotPasswordInput'),
        responses: {
          '202': { description: 'Demande acceptée' },
        },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'resetPassword',
        summary: 'Consomme un token et remplace le mot de passe',
        requestBody: body('ResetPasswordInput'),
        responses: {
          '200': { description: 'Mot de passe modifié' },
          '410': error('Token expiré ou utilisé'),
        },
      },
    },
    '/auth/email/verify': {
      post: {
        tags: ['Authentication'],
        operationId: 'verifyEmail',
        summary: 'Vérifie une adresse avec un token à usage unique',
        requestBody: body('VerifyEmailInput'),
        responses: {
          '200': { description: 'Adresse vérifiée' },
          '410': error('Token expiré ou utilisé'),
        },
      },
    },
    '/auth/me': {
      get: {
        ...secured,
        tags: ['Profile'],
        operationId: 'me',
        summary: 'Retourne le profil courant',
        responses: {
          '200': { description: 'Profil' },
          '401': error('Non authentifié'),
        },
      },
    },
    '/auth/profile': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'updateProfile',
        summary: 'Modifie le nom du profil',
        requestBody: body('UpdateProfileInput'),
        responses: {
          '200': { description: 'Profil modifié' },
          '401': error('Non authentifié'),
        },
      },
    },
    '/auth/password': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changePassword',
        summary: 'Change le mot de passe et révoque toutes les sessions',
        requestBody: body('ChangePasswordInput'),
        responses: {
          '200': { description: 'Mot de passe modifié' },
          '401': error('Mot de passe actuel incorrect'),
        },
      },
    },
    '/auth/email/change': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changeEmail',
        summary: 'Change l’email, révoque les sessions et demande une vérification',
        requestBody: body('ChangeEmailInput'),
        responses: {
          '200': { description: 'Adresse modifiée' },
          '409': error('Adresse déjà utilisée'),
        },
      },
    },
    '/auth/email/verification-notification': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'resendVerification',
        summary: 'Renvoie le lien de vérification',
        responses: {
          '202': { description: 'Demande acceptée' },
        },
      },
    },
    '/auth/logout-all': {
      post: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'logoutAll',
        summary: 'Révoque toutes les sessions',
        responses: {
          '200': { description: 'Toutes les sessions sont révoquées' },
        },
      },
    },
    '/auth/sessions': {
      get: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'listSessions',
        summary: 'Liste les appareils connectés',
        responses: {
          '200': { description: 'Sessions actives' },
        },
      },
    },
    '/auth/sessions/{sessionId}': {
      delete: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'revokeSession',
        summary: 'Révoque une session appartenant au compte',
        parameters: [
          {
            name: 'sessionId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Session révoquée' },
          '404': error('Session introuvable'),
        },
      },
    },
    '/auth/account': {
      delete: {
        ...secured,
        tags: ['Profile'],
        operationId: 'deactivateAccount',
        summary: 'Désactive le compte après confirmation',
        requestBody: body('DeactivateAccountInput'),
        responses: {
          '200': { description: 'Compte désactivé' },
          '400': error('Confirmation invalide'),
          '401': error('Mot de passe actuel incorrect'),
          '403': error('Action interdite'),
        },
      },
    },
    '/users': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listUsers',
        summary: 'Liste, filtre et pagine les utilisateurs',
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'per_page',
            in: 'query',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 20,
            },
          },
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string', maxLength: 100 },
          },
          {
            name: 'role',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['admin', 'teacher', 'learner'],
            },
          },
          {
            name: 'is_active',
            in: 'query',
            schema: { type: 'boolean' },
          },
          {
            name: 'is_verified',
            in: 'query',
            schema: { type: 'boolean' },
          },
        ],
        responses: {
          '200': { description: 'Liste paginée' },
          '403': error('Admin requis'),
        },
      },
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'createUser',
        summary: 'Crée un utilisateur avec un rôle',
        requestBody: body('CreateUserInput'),
        responses: {
          '201': { description: 'Utilisateur créé' },
          '409': error('Email utilisé'),
        },
      },
    },
    '/users/{id}': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'showUser',
        summary: 'Affiche un utilisateur',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Utilisateur' },
          '404': error('Introuvable'),
        },
      },
    },
    '/users/{id}/role': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserRole',
        summary: 'Modifie le rôle et révoque les sessions',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateUserRoleInput'),
        responses: {
          '200': { description: 'Rôle modifié' },
          '403': error('Dernier admin protégé'),
        },
      },
    },
    '/users/{id}/active': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserStatus',
        summary: 'Active ou désactive un compte',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateUserActiveInput'),
        responses: {
          '200': { description: 'Statut modifié' },
          '403': error('Action interdite'),
        },
      },
    },
    '/users/{id}/revoke-sessions': {
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'adminRevokeSessions',
        summary: 'Révoque toutes les sessions d’un utilisateur',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Sessions révoquées' },
        },
      },
    },
    '/users/{id}/security-events': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listSecurityEvents',
        summary: 'Liste les derniers événements d’authentification',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Événements' },
        },
      },
    },
    '/demo/authenticated': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAuthenticated',
        summary: 'Démontre authenticate',
        responses: {
          '200': { description: 'Autorisé' },
          '401': error('Non authentifié'),
        },
      },
    },
    '/demo/verified': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoVerified',
        summary: 'Démontre requireVerifiedEmail',
        responses: {
          '200': { description: 'Autorisé' },
          '403': error('Email non vérifié'),
        },
      },
    },
    '/demo/admin': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAdmin',
        summary: 'Démontre authorize(admin)',
        responses: {
          '200': { description: 'Autorisé' },
          '403': error('Rôle insuffisant'),
        },
      },
    },
    '/demo/teaching-team': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoTeachingTeam',
        summary: 'Démontre authorize(admin, teacher)',
        responses: {
          '200': { description: 'Autorisé' },
          '403': error('Rôle insuffisant'),
        },
      },
    },
    '/learning-paths': {
      get: {
        tags: ['Learning paths'],
        operationId: 'listLearningPaths',
        summary: 'Liste les parcours métiers et leurs cours publiés',
        responses: {
          '200': {
            description: 'Liste des parcours',
            ...json({
              type: 'object',
              properties: {
                success: { type: 'boolean', const: true },
                data: {
                  type: 'object',
                  properties: {
                    paths: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/LearningPath' },
                    },
                  },
                },
              },
            }),
          },
        },
      },
    },
    '/learning-paths/{slug}': {
      get: {
        tags: ['Learning paths'],
        operationId: 'showLearningPath',
        summary: 'Affiche un parcours et ses formations recommandées',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
              enum: ['frontend', 'backend', 'fullstack', 'mobile'],
            },
          },
        ],
        responses: {
          '200': { description: 'Parcours et cours publiés' },
          '400': error('Slug invalide'),
          '404': error('Parcours introuvable'),
        },
      },
    },
    '/courses': {
      get: {
        tags: ['Courses'],
        operationId: 'listCourses',
        summary: 'Liste les cours',
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'per_page',
            in: 'query',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 20,
            },
          },
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string', maxLength: 100 },
          },
          {
            name: 'status',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['draft', 'published', 'archived'],
            },
          },
          {
            name: 'track',
            in: 'query',
            description: 'Filtre selon le parcours métier associé',
            schema: {
              type: 'string',
              enum: ['frontend', 'backend', 'fullstack', 'mobile'],
            },
          },
          {
            name: 'technology',
            in: 'query',
            description: 'Filtre les cours enseignant cette technologie',
            schema: { type: 'string', maxLength: 50 },
          },
        ],
        responses: {
          '200': { description: 'Liste paginée de cours' },
          '401': error('Non authentifié'),
        },
      },
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourse',
        summary: 'Crée un cours',
        requestBody: body('CreateCourseInput'),
        responses: {
          '201': { description: 'Cours créé' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
        },
      },
    },
    '/courses/{id}': {
      get: {
        tags: ['Courses'],
        operationId: 'showCourse',
        summary: 'Affiche un cours',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Cours' },
          '404': error('Cours introuvable'),
        },
      },
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateCourse',
        summary: 'Modifie un cours',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateCourseInput'),
        responses: {
          '200': { description: 'Cours modifié' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Cours introuvable'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'removeCourse',
        summary: 'Supprime un cours',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Cours supprimé' },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{id}/publish': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'publishCourse',
        summary: 'Publie un cours (passe le statut à published)',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Cours publié' },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{id}/modules': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourseModule',
        summary: 'Ajoute un module à un cours',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('CreateCourseModuleInput'),
        responses: {
          '201': { description: 'Module créé' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/modules/{moduleId}/lessons': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createLesson',
        summary: 'Ajoute une leçon à un module',
        parameters: [
          {
            name: 'moduleId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('CreateLessonInput'),
        responses: {
          '201': { description: 'Leçon créée' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Module introuvable'),
        },
      },
    },
    '/courses/{courseId}/enroll': {
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'enrollInCourse',
        summary: 'Inscrit l’apprenant connecté à un cours publié',
        parameters: [
          {
            name: 'courseId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '201': { description: 'Inscription créée' },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant ou cours non publié'),
          '404': error('Cours introuvable'),
          '409': error('Apprenant déjà inscrit'),
        },
      },
    },
    '/courses/{courseId}/enrollments': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'getCourseEnrollments',
        summary: 'Liste les apprenants inscrits à un cours',
        parameters: [
          {
            name: 'courseId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Liste des inscriptions' },
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Cours introuvable'),
        },
      },
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'enrollLearnerByStaff',
        summary: 'Inscrit un apprenant à un cours publié',
        parameters: [
          {
            name: 'courseId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('EnrollLearnerInput'),
        responses: {
          '201': { description: 'Inscription créée' },
          '400': error('Identifiant invalide ou utilisateur non apprenant'),
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant ou accès interdit'),
          '404': error('Cours ou apprenant introuvable'),
          '409': error('Apprenant déjà inscrit'),
        },
      },
    },
    '/enrollments/me': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'getMyEnrollments',
        summary: 'Liste les cours auxquels l’apprenant connecté est inscrit',
        responses: {
          '200': { description: 'Liste des inscriptions personnelles' },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
        },
      },
    },
    '/enrollments/{enrollmentId}/lessons/{lessonId}/progress': {
      put: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'updateLessonProgress',
        summary: 'Marque une leçon comme terminée',
        parameters: [
          {
            name: 'enrollmentId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'lessonId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Progression mise à jour' },
          '401': error('Non authentifié'),
          '403': error('Rôle insuffisant'),
          '404': error('Inscription ou leçon introuvable'),
        },
      },
    },
    '/courses/modules/{moduleId}': {
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateModule',
        summary: 'Modifie un module',
        parameters: [
          {
            name: 'moduleId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateModuleInput'),
        responses: {
          '200': { description: 'Module modifié' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Module introuvable'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteModule',
        summary: 'Supprime un module vide',
        parameters: [
          {
            name: 'moduleId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Module supprimé' },
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Module introuvable'),
          '409': error('Le module contient encore des leçons'),
        },
      },
    },
    '/courses/lessons/{lessonId}': {
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateLesson',
        summary: 'Modifie une leçon',
        parameters: [
          {
            name: 'lessonId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: body('UpdateLessonInput'),
        responses: {
          '200': { description: 'Leçon modifiée' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Leçon introuvable'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteLesson',
        summary: 'Supprime une leçon',
        parameters: [
          {
            name: 'lessonId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Leçon supprimée' },
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Leçon introuvable'),
        },
      },
    },

    // Routes du module Lives
    '/lives': {
      get: {
        ...secured,
        tags: ['Lives'],
        operationId: 'listTeacherLives',
        summary: 'Liste les lives de l’enseignant connecté',
        responses: {
          '200': { description: 'Liste des lives de l’enseignant' },
          '401': error('Non authentifié'),
          '403': error('Enseignant requis'),
        },
      },
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'createLive',
        summary: 'Crée un live pour un cours appartenant à l’enseignant',
        requestBody: body('CreateLiveInput'),
        responses: {
          '201': { description: 'Live créé' },
          '400': error('Données invalides'),
          '401': error('Non authentifié'),
          '403': error('Enseignant requis ou cours non autorisé'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/lives/learner': {
      get: {
        ...secured,
        tags: ['Lives'],
        operationId: 'listLearnerLives',
        summary:
          'Liste les lives des cours auxquels l’apprenant est inscrit',
        responses: {
          '200': { description: 'Liste des lives accessibles' },
          '401': error('Non authentifié'),
          '403': error('Apprenant requis'),
        },
      },
    },
    '/lives/ended': {
      get: {
        ...secured,
        tags: ['Lives'],
        operationId: 'listEndedLives',
        summary:
          'Liste paginée des lives terminés (enseignant, apprenant ou administrateur)',
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'per_page',
            in: 'query',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 8,
            },
          },
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string', maxLength: 100 },
            description: 'Recherche par titre du cours',
          },
          {
            name: 'duration',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['short', 'medium', 'long'],
            },
            description:
              'Durée : short (< 30 min), medium (30 à 60 min), long (> 60 min)',
          },
          {
            name: 'sort',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['date_desc', 'date_asc'],
              default: 'date_desc',
            },
            description: 'Tri par date de fin',
          },
        ],
        responses: {
          '200': { description: 'Liste paginée des lives terminés' },
          '400': error('Paramètres invalides'),
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
        },
      },
    },
    '/lives/ended/{liveId}': {
      get: {
        ...secured,
        tags: ['Lives'],
        operationId: 'getEndedLiveDetails',
        summary:
          'Retourne le détail d’un live terminé et la liste de ses participants',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Détail du live et participants' },
          '401': error('Non authentifié'),
          '403': error('Accès interdit'),
          '404': error('Live terminé introuvable'),
        },
      },
    },
    '/lives/public/{slug}': {
      get: {
        tags: ['Lives'],
        operationId: 'getPublicLive',
        summary: 'Retourne les informations publiques d’un live',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': { description: 'Informations publiques du live' },
          '404': error('Live introuvable'),
        },
      },
    },
    '/lives/public/participants/{participantId}/status': {
      get: {
        tags: ['Lives'],
        operationId: 'getLiveParticipantStatus',
        summary: 'Retourne le statut d’un participant en salle d’attente',
        parameters: [
          {
            name: 'participantId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Statut du participant' },
          '400': error('Identifiant invalide'),
          '404': error('Participant ou live introuvable'),
        },
      },
    },
    '/lives/public/participants/{participantId}/ticket': {
      post: {
        tags: ['Lives'],
        operationId: 'issueLiveParticipantTicket',
        summary:
          'Délivre un ticket à un participant accepté depuis la salle d’attente',
        parameters: [
          {
            name: 'participantId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Ticket d’accès délivré' },
          '400': error('Identifiant invalide'),
          '403': error('Demande refusée'),
          '404': error('Participant ou live introuvable'),
          '409': error('Demande en attente ou live non démarré'),
        },
      },
    },
    '/lives/{liveId}/end': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'endLive',
        summary: 'Termine un Live démarré',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Live terminé' },
          '400': error('Identifiant invalide'),
          '401': error('Non authentifié'),
          '403': error('Action réservée à l’enseignant propriétaire'),
          '404': error('Live introuvable'),
          '409': error('Live non démarré ou déjà terminé'),
        },
      },
    },
    '/lives/{liveId}/teacher-token': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'createLiveTeacherToken',
        summary: 'Génère le JWT LiveKit de l’enseignant propriétaire',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'JWT LiveKit généré' },
          '400': error('Identifiant invalide'),
          '401': error('Non authentifié'),
          '403': error('Action réservée à l’enseignant propriétaire'),
          '404': error('Live introuvable'),
          '409': error('Live non démarré ou terminé'),
          '503': error('Service LiveKit indisponible'),
        },
      },
    },
    '/lives/public/{slug}/join': {
      post: {
        tags: ['Lives'],
        operationId: 'joinPublicLive',
        summary: 'Permet à un invité de rejoindre un live public',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: body('PublicJoinInput'),
        responses: {
          '201': { description: 'Demande de participation créée' },
          '400': error('Données invalides'),
          '404': error('Live introuvable'),
          '409': error('Live terminé ou accès non autorisé'),
        },
      },
    },
        '/lives/{sessionId}/start': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'startLive',
        summary: 'Démarre un live et initialise sa salle LiveKit',
        parameters: [
          {
            name: 'sessionId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Live démarré avec succès' },
          '400': error('Identifiant de session invalide'),
          '401': error('Non authentifié'),
          '403': error('Action réservée à l’enseignant propriétaire'),
          '404': error('Live introuvable'),
          '409': error('Live déjà démarré ou terminé'),
          '503': error('Service LiveKit indisponible'),
        },
      },
    },
    '/lives/{liveId}/join': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'joinLiveAsLearner',
        summary: 'Permet à un apprenant inscrit d’accéder à un live réservé',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '201': { description: 'Participation autorisée' },
          '401': error('Non authentifié'),
          '403': error('Accès réservé aux apprenants inscrits'),
          '404': error('Live introuvable'),
          '409': error('Live terminé ou participation déjà existante'),
        },
      },
    },
    '/lives/{liveId}/participants': {
      get: {
        ...secured,
        tags: ['Lives'],
        operationId: 'listWaitingParticipants',
        summary: 'Liste les participants en attente dans la salle d’attente',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Liste des participants en attente' },
          '401': error('Non authentifié'),
          '403': error('Accès réservé à l’enseignant propriétaire'),
          '404': error('Live introuvable'),
        },
      },
    },
    '/lives/{liveId}/participants/{participantId}/admit': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'admitLiveParticipant',
        summary: 'Accepte un participant dans la salle d’attente',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'participantId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Participant accepté et ticket délivré' },
          '401': error('Non authentifié'),
          '403': error('Action réservée à l’enseignant propriétaire'),
          '404': error('Live ou participant introuvable'),
          '409': error('Participant déjà traité'),
        },
      },
    },
    '/lives/{liveId}/participants/{participantId}/reject': {
      post: {
        ...secured,
        tags: ['Lives'],
        operationId: 'rejectLiveParticipant',
        summary: 'Refuse un participant dans la salle d’attente',
        parameters: [
          {
            name: 'liveId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'participantId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': { description: 'Participant refusé' },
          '401': error('Non authentifié'),
          '403': error('Action réservée à l’enseignant propriétaire'),
          '404': error('Live ou participant introuvable'),
          '409': error('Participant déjà traité'),
        },
      },
    },
  },
} as const
