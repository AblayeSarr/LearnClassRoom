
import type { Sequelize } from 'sequelize'

import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { User } from '../modules/users/user.model.js'
import { Course } from '../modules/courses/course.model.js'
import { CourseModule } from '../modules/courses/course-module.model.js'
import { Lesson } from '../modules/courses/lesson.model.js'
import { LearningPath } from '../modules/learning-paths/learning-path.model.js'
import { LearningPathCourse } from '../modules/learning-paths/learning-path-course.model.js'
import { Enrollment } from '../modules/enrollments/enrollment.model.js'
import { LessonProgress } from '../modules/enrollments/lesson-progress.model.js'
import { Live } from '../modules/lives/live.model.js'
import { LiveParticipant } from '../modules/lives/live-participant.model.js'
import { Exercise } from '../modules/exercises/exercise.model.js'
import { ExerciseSubmission } from '../modules/exercises/exercise-submission.model.js'
import { Question } from '../modules/quizzes/question.model.js'
import { Quiz } from '../modules/quizzes/quiz.model.js'
import { QuizQuestion } from '../modules/quizzes/quiz-question.model.js'
import { QuizAttempt } from '../modules/quizzes/quiz-attempt.model.js'

import { sequelize } from './sequelize.js'

let initializedWith: Sequelize | null = null

export function initializeModels(
  database: Sequelize = sequelize,
): void {
  if (initializedWith === database) return

  if (initializedWith !== null) {
    throw new Error(
      'Les modèles sont déjà initialisés avec une autre connexion Sequelize.',
    )
  }

  // Initialisation des modèles
  User.initModel(database)
  RefreshToken.initModel(database)
  OneTimeToken.initModel(database)
  AuthAuditEvent.initModel(database)

  Course.initModel(database)
  CourseModule.initModel(database)
  Lesson.initModel(database)

  LearningPath.initModel(database)
  LearningPathCourse.initModel(database)

  Enrollment.initModel(database)
  LessonProgress.initModel(database)

  Live.initModel(database)
  LiveParticipant.initModel(database)

  Exercise.initModel(database)
  ExerciseSubmission.initModel(database)

  Question.initModel(database)
  Quiz.initModel(database)
  QuizQuestion.initModel(database)
  QuizAttempt.initModel(database)

  // Associations Auth
  User.hasMany(RefreshToken, {
    foreignKey: 'userId',
    as: 'refreshTokens',
    onDelete: 'CASCADE',
  })

  RefreshToken.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  User.hasMany(OneTimeToken, {
    foreignKey: 'userId',
    as: 'oneTimeTokens',
    onDelete: 'CASCADE',
  })

  OneTimeToken.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  User.hasMany(AuthAuditEvent, {
    foreignKey: 'userId',
    as: 'authAuditEvents',
    onDelete: 'CASCADE',
  })

  AuthAuditEvent.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  // Associations Courses
  User.hasMany(Course, {
    foreignKey: 'creatorId',
    as: 'createdCourses',
  })

  Course.belongsTo(User, {
    foreignKey: 'creatorId',
    as: 'creator',
  })

  Course.hasMany(CourseModule, {
    foreignKey: 'courseId',
    as: 'modules',
    onDelete: 'CASCADE',
  })

  CourseModule.belongsTo(Course, {
    foreignKey: 'courseId',
    as: 'course',
  })

  CourseModule.hasMany(Lesson, {
    foreignKey: 'moduleId',
    as: 'lessons',
    onDelete: 'CASCADE',
  })

  Lesson.belongsTo(CourseModule, {
    foreignKey: 'moduleId',
    as: 'module',
  })

  // Associations Learning Paths / Parcours métiers
  LearningPath.belongsToMany(Course, {
    through: LearningPathCourse,
    foreignKey: 'learningPathId',
    otherKey: 'courseId',
    as: 'courses',
  })

  Course.belongsToMany(LearningPath, {
    through: LearningPathCourse,
    foreignKey: 'courseId',
    otherKey: 'learningPathId',
    as: 'learningPaths',
  })

  LearningPath.hasMany(LearningPathCourse, {
    foreignKey: 'learningPathId',
    as: 'pathCourses',
    onDelete: 'CASCADE',
  })

  LearningPathCourse.belongsTo(LearningPath, {
    foreignKey: 'learningPathId',
    as: 'learningPath',
  })

  Course.hasMany(LearningPathCourse, {
    foreignKey: 'courseId',
    as: 'pathCourses',
    onDelete: 'CASCADE',
  })

  LearningPathCourse.belongsTo(Course, {
    foreignKey: 'courseId',
    as: 'course',
  })

  // Associations Enrollments
  Course.hasMany(Enrollment, {
    foreignKey: 'courseId',
    as: 'enrollments',
    onDelete: 'CASCADE',
  })

  Enrollment.belongsTo(Course, {
    foreignKey: 'courseId',
    as: 'course',
  })

  User.hasMany(Enrollment, {
    foreignKey: 'learnerId',
    as: 'enrollments',
    onDelete: 'CASCADE',
  })

  Enrollment.belongsTo(User, {
    foreignKey: 'learnerId',
    as: 'learner',
  })

  Enrollment.hasMany(LessonProgress, {
    foreignKey: 'enrollmentId',
    as: 'lessonProgress',
    onDelete: 'CASCADE',
  })

  LessonProgress.belongsTo(Enrollment, {
    foreignKey: 'enrollmentId',
    as: 'enrollment',
  })

  Lesson.hasMany(LessonProgress, {
    foreignKey: 'lessonId',
    as: 'progress',
    onDelete: 'CASCADE',
  })

  LessonProgress.belongsTo(Lesson, {
    foreignKey: 'lessonId',
    as: 'lesson',
  })

  // Associations Exercises
  Lesson.hasMany(Exercise, {
    foreignKey: 'lessonId',
    as: 'exercises',
    onDelete: 'CASCADE',
  })

  Exercise.belongsTo(Lesson, {
    foreignKey: 'lessonId',
    as: 'lesson',
  })

  Exercise.hasMany(ExerciseSubmission, {
    foreignKey: 'exerciseId',
    as: 'submissions',
    onDelete: 'CASCADE',
  })

  ExerciseSubmission.belongsTo(Exercise, {
    foreignKey: 'exerciseId',
    as: 'exercise',
  })

  User.hasMany(ExerciseSubmission, {
    foreignKey: 'userId',
    as: 'exerciseSubmissions',
    onDelete: 'CASCADE',
  })

  ExerciseSubmission.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  // Associations Quiz & banque de questions
  Lesson.hasMany(Quiz, {
    foreignKey: 'lessonId',
    as: 'quizzes',
    onDelete: 'CASCADE',
  })

  Quiz.belongsTo(Lesson, {
    foreignKey: 'lessonId',
    as: 'lesson',
  })

  Quiz.belongsToMany(Question, {
    through: QuizQuestion,
    foreignKey: 'quizId',
    otherKey: 'questionId',
    as: 'questions',
  })

  Question.belongsToMany(Quiz, {
    through: QuizQuestion,
    foreignKey: 'questionId',
    otherKey: 'quizId',
    as: 'quizzes',
  })

  Quiz.hasMany(QuizQuestion, {
    foreignKey: 'quizId',
    as: 'quizQuestions',
    onDelete: 'CASCADE',
  })

  QuizQuestion.belongsTo(Quiz, {
    foreignKey: 'quizId',
    as: 'quiz',
  })

  Question.hasMany(QuizQuestion, {
    foreignKey: 'questionId',
    as: 'quizQuestions',
    onDelete: 'CASCADE',
  })

  QuizQuestion.belongsTo(Question, {
    foreignKey: 'questionId',
    as: 'question',
  })

  Quiz.hasMany(QuizAttempt, {
    foreignKey: 'quizId',
    as: 'attempts',
    onDelete: 'CASCADE',
  })

  QuizAttempt.belongsTo(Quiz, {
    foreignKey: 'quizId',
    as: 'quiz',
  })

  User.hasMany(QuizAttempt, {
    foreignKey: 'userId',
    as: 'quizAttempts',
    onDelete: 'CASCADE',
  })

  QuizAttempt.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  User.hasMany(Question, {
    foreignKey: 'createdBy',
    as: 'createdQuestions',
    onDelete: 'SET NULL',
  })

  Question.belongsTo(User, {
    foreignKey: 'createdBy',
    as: 'creator',
  })

  User.hasMany(Quiz, {
    foreignKey: 'createdBy',
    as: 'createdQuizzes',
    onDelete: 'SET NULL',
  })

  Quiz.belongsTo(User, {
    foreignKey: 'createdBy',
    as: 'creator',
  })

  // Associations Lives
  User.hasMany(Live, {
    foreignKey: 'teacherId',
    as: 'hostedLives',
    onDelete: 'CASCADE',
  })

  Live.belongsTo(User, {
    foreignKey: 'teacherId',
    as: 'teacher',
  })

  Course.hasMany(Live, {
    foreignKey: 'courseId',
    as: 'lives',
    onDelete: 'CASCADE',
  })

  Live.belongsTo(Course, {
    foreignKey: 'courseId',
    as: 'course',
  })

  // Associations LiveParticipants
  Live.hasMany(LiveParticipant, {
    foreignKey: 'liveId',
    as: 'participants',
    onDelete: 'CASCADE',
  })

  LiveParticipant.belongsTo(Live, {
    foreignKey: 'liveId',
    as: 'live',
  })

  User.hasMany(LiveParticipant, {
    foreignKey: 'userId',
    as: 'liveParticipations',
    onDelete: 'CASCADE',
  })

  LiveParticipant.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user',
  })

  initializedWith = database
}

export const Models = {
  User,
  RefreshToken,
  OneTimeToken,
  AuthAuditEvent,
  Course,
  CourseModule,
  Lesson,
  LearningPath,
  LearningPathCourse,
  Enrollment,
  LessonProgress,
  Live,
  LiveParticipant,
  Exercise,
  ExerciseSubmission,
}
