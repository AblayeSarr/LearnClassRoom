import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { Question } from './question.model.js'
import type { Quiz } from './quiz.model.js'

export class QuizQuestion extends Model<
  InferAttributes<QuizQuestion>,
  InferCreationAttributes<QuizQuestion>
> {
  declare id: CreationOptional<string>
  declare quizId: string
  declare questionId: string
  declare position: CreationOptional<number>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare question?: Question
  declare quiz?: Quiz

  static initModel(sequelize: Sequelize): typeof QuizQuestion {
    QuizQuestion.init(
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
        questionId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'question_id',
        },
        position: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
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
        tableName: 'quiz_questions',
        modelName: 'QuizQuestion',
        underscored: true,
      },
    )

    return QuizQuestion
  }
}
