import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { Quiz } from './quiz.model.js'

export interface QuizQuestionResult {
  question_id: string
  prompt: string
  options: string[]
  selected_options: number[]
  correct_options: number[]
  is_correct: boolean
  explanation: string | null
  skill: string
  technology: string
}

export interface QuizSkillResult {
  skill: string
  correct: number
  total: number
  percentage: number
}

export class QuizAttempt extends Model<
  InferAttributes<QuizAttempt>,
  InferCreationAttributes<QuizAttempt>
> {
  declare id: CreationOptional<string>
  declare quizId: string
  declare userId: string
  declare questionIds: string[]
  declare answers: Record<string, number[]> | null
  declare correctCount: CreationOptional<number>
  declare total: CreationOptional<number>
  declare score: CreationOptional<number>
  declare passed: CreationOptional<boolean>
  declare results: QuizQuestionResult[] | null
  declare skillResults: QuizSkillResult[] | null
  declare startedAt: Date
  declare completedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare quiz?: Quiz

  static initModel(sequelize: Sequelize): typeof QuizAttempt {
    QuizAttempt.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        quizId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'quiz_id',
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'user_id',
        },
        questionIds: {
          type: DataTypes.JSON,
          allowNull: false,
          field: 'question_ids',
        },
        answers: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        correctCount: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
          field: 'correct_count',
        },
        total: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        score: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        passed: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        results: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        skillResults: {
          type: DataTypes.JSON,
          allowNull: true,
          field: 'skill_results',
        },
        startedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'started_at',
        },
        completedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          field: 'completed_at',
        },
        createdAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'created_at',
        },
        updatedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'updated_at',
        },
      },
      {
        sequelize,
        tableName: 'quiz_attempts',
        modelName: 'QuizAttempt',
        underscored: true,
      },
    )

    return QuizAttempt
  }

  toSafeJSON() {
    return {
      id: this.id,
      quiz_id: this.quizId,
      user_id: this.userId,
      question_ids: this.questionIds ?? [],
      answers: this.answers ?? {},
      correct_count: this.correctCount,
      total: this.total,
      score: this.score,
      passed: this.passed,
      results: this.results ?? null,
      skill_results: this.skillResults ?? [],
      started_at: this.startedAt,
      completed_at: this.completedAt,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  /** Version sans les réponses détaillées (avant correction). */
  toSummaryJSON() {
    return {
      id: this.id,
      quiz_id: this.quizId,
      user_id: this.userId,
      total: this.total,
      score: this.score,
      passed: this.passed,
      started_at: this.startedAt,
      completed_at: this.completedAt,
    }
  }
}
