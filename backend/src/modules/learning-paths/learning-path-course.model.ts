import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { Course } from '../courses/course.model.js'
import type { LearningPath } from './learning-path.model.js'

export class LearningPathCourse extends Model<
  InferAttributes<LearningPathCourse>,
  InferCreationAttributes<LearningPathCourse>
> {
  declare id: CreationOptional<string>
  declare learningPathId: string
  declare courseId: string
  declare position: CreationOptional<number>
  declare isRequired: CreationOptional<boolean>
  declare course?: Course
  declare learningPath?: LearningPath
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LearningPathCourse {
    LearningPathCourse.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        learningPathId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'learning_path_id',
        },
        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'course_id',
        },
        position: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        isRequired: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          field: 'is_required',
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
        tableName: 'learning_path_courses',
        modelName: 'LearningPathCourse',
      },
    )

    return LearningPathCourse
  }

  toSafeJSON() {
    return {
      id: this.id,
      learning_path_id: this.learningPathId,
      course_id: this.courseId,
      position: this.position,
      is_required: this.isRequired,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
