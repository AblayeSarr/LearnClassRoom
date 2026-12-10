import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export interface ExerciseTestResultSnapshot {
  name: string
  passed: boolean
  message?: string
  expected?: unknown
  actual?: unknown
}

export class ExerciseSubmission extends Model<
  InferAttributes<ExerciseSubmission>,
  InferCreationAttributes<ExerciseSubmission>
> {
  declare id: CreationOptional<string>
  declare exerciseId: string
  declare userId: string
  declare code: string
  declare passed: boolean
  declare results: unknown
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof ExerciseSubmission {
    ExerciseSubmission.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        exerciseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'exercise_id',
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'user_id',
        },
        code: {
          type: DataTypes.TEXT,
          allowNull: false,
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
        tableName: 'exercise_submissions',
        modelName: 'ExerciseSubmission',
        underscored: true,
      },
    )

    return ExerciseSubmission
  }

  toSafeJSON() {
    return {
      id: this.id,
      exercise_id: this.exerciseId,
      user_id: this.userId,
      code: this.code,
      passed: this.passed,
      results: this.results ?? null,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
