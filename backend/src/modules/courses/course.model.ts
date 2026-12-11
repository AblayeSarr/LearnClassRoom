
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { User } from '../users/user.model.js'
import type { LearningPath } from '../learning-paths/learning-path.model.js'
import { toStringArray } from '../../shared/string-array.js'

export type CourseStatus = 'draft' | 'published' | 'archived'
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced'
export type CourseTrack = 'frontend' | 'backend' | 'fullstack' | 'mobile'
export type CourseDomain = 'web' | 'data' | 'design' | 'productivite'

export class Course extends Model<
  InferAttributes<Course>,
  InferCreationAttributes<Course>
> {
  declare id: CreationOptional<string>
  declare title: string
  declare description: string | null
  declare status: CreationOptional<CourseStatus>
  declare level: CreationOptional<CourseLevel>
  declare publishedAt: CreationOptional<Date | null>
  declare creatorId: CreationOptional<string | null>
  declare imageUrl: CreationOptional<string | null>
  declare technologies: CreationOptional<string[] | null>
  declare skills: CreationOptional<string[] | null>
  declare objectives: CreationOptional<string[] | null>
  declare prerequisites: CreationOptional<string[] | null>
  declare creator?: User | null
  declare learningPaths?: LearningPath[]
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Course {
    Course.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        title: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        status: {
          type: DataTypes.ENUM('draft', 'published', 'archived'),
          allowNull: false,
          defaultValue: 'draft',
        },
        level: {
          type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
          allowNull: false,
          defaultValue: 'beginner',
        },
        publishedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          field: 'published_at',
        },
        creatorId: {
          type: DataTypes.UUID,
          allowNull: true,
          field: 'creator_id',
        },
        imageUrl: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'image_url',
        },
        technologies: {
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
        prerequisites: {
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
        tableName: 'courses',
        modelName: 'Course',
      },
    )

    return Course
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      status: this.status,
      level: this.level,
      published_at: this.publishedAt,
      creator_id: this.creatorId,
      image_url: this.imageUrl,
      technologies: toStringArray(this.technologies),
      skills: toStringArray(this.skills),
      objectives: toStringArray(this.objectives),
      prerequisites: toStringArray(this.prerequisites),

      ...(this.learningPaths !== undefined
        ? {
            learning_paths: this.learningPaths.map((path) => ({
              id: path.id,
              slug: path.slug,
              title: path.title,
            })),
          }
        : {}),

      ...(this.creator !== undefined
        ? {
            creator: this.creator
              ? {
                  id: this.creator.id,
                  name: this.creator.name,
                  role: this.creator.role,
                }
              : null,
          }
        : {}),

      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
