import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { QuizQuestion } from './quiz-question.model.js'

export class Quiz extends Model<
  InferAttributes<Quiz>,
  InferCreationAttributes<Quiz>
> {
  declare id: CreationOptional<string>
  declare lessonId: string
  declare title: string
  declare description: string | null
  declare passScore: CreationOptional<number>
  declare randomize: CreationOptional<boolean>
  declare questionCount: CreationOptional<number | null>
  declare isPublished: CreationOptional<boolean>
  declare position: CreationOptional<number>
  declare createdBy: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare quizQuestions?: QuizQuestion[]

  static initModel(sequelize: Sequelize): typeof Quiz {
    Quiz.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        lessonId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'lesson_id',
        },
        title: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        passScore: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 60,
          field: 'pass_score',
        },
        randomize: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        questionCount: {
          type: DataTypes.INTEGER,
          allowNull: true,
          field: 'question_count',
        },
        isPublished: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          field: 'is_published',
        },
        position: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        createdBy: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'created_by',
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
        tableName: 'quizzes',
        modelName: 'Quiz',
        underscored: true,
      },
    )

    return Quiz
  }

  toSafeJSON() {
    return {
      id: this.id,
      lesson_id: this.lessonId,
      title: this.title,
      description: this.description,
      pass_score: this.passScore,
      randomize: this.randomize,
      question_count: this.questionCount,
      is_published: this.isPublished,
      position: this.position,
      created_by: this.createdBy,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
