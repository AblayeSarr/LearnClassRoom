
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { Course } from '../courses/course.model.js'
import type { User } from '../users/user.model.js'

export type LiveAccessMode =
  | 'enrolled_only'
  | 'public'
  | 'public_waiting_room'

export type LiveStatus = 'scheduled' | 'live' | 'ended'

export type LiveDuration = number // minutes

export class Live extends Model<
  InferAttributes<Live>,
  InferCreationAttributes<Live>
> {
  declare id: CreationOptional<string>
  declare title: string
  declare courseId: string
  declare teacherId: string
  declare accessMode: LiveAccessMode
  declare status: CreationOptional<LiveStatus>
  declare slug: string
  declare scheduledAt: Date
  declare startedAt: CreationOptional<Date | null>
  declare endedAt: CreationOptional<Date | null>
  declare duration: number
  declare course?: Course | null
  declare teacher?: User | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Live {
    Live.init(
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
        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'course_id',
        },
        teacherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'teacher_id',
        },
        accessMode: {
          type: DataTypes.ENUM(
            'enrolled_only',
            'public',
            'public_waiting_room',
          ),
          allowNull: false,
          field: 'access_mode',
        },
        status: {
          type: DataTypes.ENUM('scheduled', 'live', 'ended'),
          allowNull: false,
          defaultValue: 'scheduled',
        },
        slug: {
          type: DataTypes.STRING(100),
          allowNull: false,
          unique: true,
        },
        scheduledAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'scheduled_at',
        },
        startedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'started_at',
        },
        endedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'ended_at',
        },
        duration: {
          type: DataTypes.INTEGER,
          allowNull: false,
          field: 'duration',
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
        tableName: 'lives',
        modelName: 'Live',
      },
    )

    return Live
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      course_id: this.courseId,
      teacher_id: this.teacherId,
      access_mode: this.accessMode,
      status: this.status,
      slug: this.slug,
      scheduled_at: this.scheduledAt,
      started_at: this.startedAt,
      ended_at: this.endedAt,
      duration: this.duration,
      ...(this.course !== undefined
        ? {
            course: this.course
              ? {
                  id: this.course.id,
                  title: this.course.title,
                }
              : null,
          }
        : {}),
      ...(this.teacher !== undefined
        ? {
            teacher: this.teacher
              ? {
                  id: this.teacher.id,
                  name: this.teacher.name,
                  email: this.teacher.email,
                }
              : null,
          }
        : {}),
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
