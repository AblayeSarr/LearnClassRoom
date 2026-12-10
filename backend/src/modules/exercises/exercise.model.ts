import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export const EXERCISE_LANGUAGES = [
  'html',
  'css',
  'javascript',
  'typescript',
  'python',
  'php',
] as const

export type ExerciseLanguage = (typeof EXERCISE_LANGUAGES)[number] | (string & {})

// ============================================
// Définition des tests automatiques
// ============================================

export type ExerciseTest =
  // Le code s'exécute sans erreur (code de sortie 0, pas d'exception).
  | { kind: 'no_error'; name?: string }
  // Sortie standard comparée à un résultat attendu.
  | {
      kind: 'stdout'
      name?: string
      input?: string
      expected: string
      match?: 'exact' | 'trim' | 'contains'
    }
  // (JS / TS) Expression évaluée après le code de l'apprenant.
  | { kind: 'expression'; name?: string; expression: string; expected: unknown }
  // (JS / TS / Python / PHP) Appel d'une fonction avec des arguments.
  | {
      kind: 'function'
      name?: string
      functionName: string
      args?: unknown[]
      expected: unknown
    }
  // (HTML) Vérification de la structure du DOM produit.
  | {
      kind: 'html'
      name?: string
      selector: string
      count?: number
      text?: string
      textContains?: string
      attribute?: string
      attributeValue?: string
    }
  // (CSS) Vérification de la présence d'une règle CSS.
  | {
      kind: 'css'
      name?: string
      selector: string
      property: string
      value?: string
      valueContains?: string
    }

export class Exercise extends Model<
  InferAttributes<Exercise>,
  InferCreationAttributes<Exercise>
> {
  declare id: CreationOptional<string>
  declare lessonId: string
  declare title: string
  declare instructions: string | null
  declare language: ExerciseLanguage
  declare starterCode: string | null
  declare previewHtml: string | null
  declare tests: ExerciseTest[]
  declare position: CreationOptional<number>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Exercise {
    Exercise.init(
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
        instructions: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        language: {
          type: DataTypes.STRING(50),
          allowNull: false,
          defaultValue: 'javascript',
        },
        starterCode: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'starter_code',
        },
        previewHtml: {
          type: DataTypes.TEXT,
          allowNull: true,
          field: 'preview_html',
        },
        tests: {
          type: DataTypes.JSON,
          allowNull: false,
          defaultValue: [],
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
        tableName: 'exercises',
        modelName: 'Exercise',
        underscored: true,
      },
    )

    return Exercise
  }

  toSafeJSON() {
    return {
      id: this.id,
      lesson_id: this.lessonId,
      title: this.title,
      instructions: this.instructions,
      language: this.language,
      starter_code: this.starterCode,
      preview_html: this.previewHtml,
      tests: this.tests ?? [],
      position: this.position,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
