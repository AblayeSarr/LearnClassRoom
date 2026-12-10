import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export const QUESTION_TYPES = ['single', 'multiple'] as const
export const QUESTION_LEVELS = ['beginner', 'intermediate', 'advanced'] as const

export type QuestionType = (typeof QUESTION_TYPES)[number]
export type QuestionLevel = (typeof QUESTION_LEVELS)[number]

export class Question extends Model<
  InferAttributes<Question>,
  InferCreationAttributes<Question>
> {
  declare id: CreationOptional<string>
  declare technology: string
  declare skill: string
  declare level: CreationOptional<QuestionLevel>
  declare type: CreationOptional<QuestionType>
  declare prompt: string
  declare options: string[]
  declare correctOptions: number[]
  declare explanation: string | null
  declare isActive: CreationOptional<boolean>
  declare createdBy: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Question {
    Question.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        technology: {
          type: DataTypes.STRING(50),
          allowNull: false,
        },
        skill: {
          type: DataTypes.STRING(150),
          allowNull: false,
        },
        level: {
          type: DataTypes.STRING(20),
          allowNull: false,
          defaultValue: 'beginner',
        },
        type: {
          type: DataTypes.STRING(20),
          allowNull: false,
          defaultValue: 'single',
        },
        prompt: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        options: {
          type: DataTypes.JSON,
          allowNull: false,
        },
        correctOptions: {
          type: DataTypes.JSON,
          allowNull: false,
          field: 'correct_options',
        },
        explanation: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        isActive: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          field: 'is_active',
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
        tableName: 'questions',
        modelName: 'Question',
        underscored: true,
      },
    )

    return Question
  }

  /** Version publique : les réponses et explications sont masquées. */
  toPublicJSON() {
    return {
      id: this.id,
      technology: this.technology,
      skill: this.skill,
      level: this.level,
      type: this.type,
      prompt: this.prompt,
      options: Array.isArray(this.options) ? this.options : [],
    }
  }

  toSafeJSON() {
    return {
      ...this.toPublicJSON(),
      correct_options: Array.isArray(this.correctOptions)
        ? this.correctOptions
        : [],
      explanation: this.explanation,
      is_active: this.isActive,
      created_by: this.createdBy,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
