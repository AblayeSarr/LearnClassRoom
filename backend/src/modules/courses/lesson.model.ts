  import {
    DataTypes,
    Model,
    type CreationOptional,
    type InferAttributes,
    type InferCreationAttributes,
    type Sequelize,
  } from 'sequelize'

  export class Lesson extends Model<
    InferAttributes<Lesson>,
    InferCreationAttributes<Lesson>
  > {
    declare id: CreationOptional<string>
    declare moduleId: string
    declare title: string
    declare content: string | null
    declare position: CreationOptional<number>
    declare createdAt: CreationOptional<Date>
    declare updatedAt: CreationOptional<Date>
    declare deletedAt: CreationOptional<Date | null>
  declare exercises?: import('../exercises/exercise.model.js').Exercise[]
  declare quizzes?: import('../quizzes/quiz.model.js').Quiz[]

    static initModel(sequelize: Sequelize): typeof Lesson {
      Lesson.init(
        {
          id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
          },
          moduleId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'module_id',
          },
          title: {
            type: DataTypes.STRING(200),
            allowNull: false,
          },
          content: {
            type: DataTypes.TEXT,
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
          deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
          },
        },
        {
          sequelize,
          tableName: 'lessons',
          modelName: 'Lesson',
          underscored: true,
          timestamps: true,
          paranoid: true,
        },
      )

      return Lesson
    }

    toSafeJSON() {
      return {
        id: this.id,
        module_id: this.moduleId,
        title: this.title,
        content: this.content,
        position: this.position,
        created_at: this.createdAt,
        updated_at: this.updatedAt,
        deleted_at: this.deletedAt,
      }
    }
  }
