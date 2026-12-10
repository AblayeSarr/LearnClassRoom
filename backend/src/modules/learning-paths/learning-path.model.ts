import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import { toStringArray } from '../../shared/string-array.js'
import type { Course } from '../courses/course.model.js'

export type LearningPathSlug = 'frontend' | 'backend' | 'fullstack' | 'mobile'

export class LearningPath extends Model<
  InferAttributes<LearningPath>,
  InferCreationAttributes<LearningPath>
> {
  declare id: CreationOptional<string>
  declare slug: string
  declare title: string
  declare description: string | null
  declare prerequisites: CreationOptional<string[] | null>
  declare skills: CreationOptional<string[] | null>
  declare objectives: CreationOptional<string[] | null>
  declare technologies: CreationOptional<string[] | null>
  declare position: CreationOptional<number>
  declare courses?: Course[]
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LearningPath {
    LearningPath.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        slug: {
          type: DataTypes.STRING(50),
          allowNull: false,
        },
        title: {
          type: DataTypes.STRING(150),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        prerequisites: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        skills: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        objectives: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        technologies: {
          type: DataTypes.JSON,
          allowNull: true,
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
        tableName: 'learning_paths',
        modelName: 'LearningPath',
      },
    )

    return LearningPath
  }

  toSafeJSON() {
    return {
      id: this.id,
      slug: this.slug,
      title: this.title,
      description: this.description,
      prerequisites: toStringArray(this.prerequisites),
      skills: toStringArray(this.skills),
      objectives: toStringArray(this.objectives),
      technologies: toStringArray(this.technologies),
      position: this.position,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
