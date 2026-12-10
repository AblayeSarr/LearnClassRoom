
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

import type { User } from '../users/user.model.js'

export type LiveParticipantStatus =
  | 'waiting'
  | 'admitted'
  | 'rejected'

export class LiveParticipant extends Model<
  InferAttributes<LiveParticipant>,
  InferCreationAttributes<LiveParticipant>
> {
  declare id: CreationOptional<string>
  declare liveId: string
  declare userId: CreationOptional<string | null>
  declare guestName: CreationOptional<string | null>
  declare guestEmail: CreationOptional<string | null>
  declare status: CreationOptional<LiveParticipantStatus>

  declare ticketHash: CreationOptional<string | null>
  declare ticketExpiresAt: CreationOptional<Date | null>
  declare ticketUsedAt: CreationOptional<Date | null>
  declare user?: User | null

  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LiveParticipant {
    LiveParticipant.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        liveId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'live_id',
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: true,
          defaultValue: null,
          field: 'user_id',
        },
        guestName: {
          type: DataTypes.STRING(150),
          allowNull: true,
          defaultValue: null,
          field: 'guest_name',
        },
        guestEmail: {
          type: DataTypes.STRING(254),
          allowNull: true,
          defaultValue: null,
          field: 'guest_email',
        },
        status: {
          type: DataTypes.ENUM('waiting', 'admitted', 'rejected'),
          allowNull: false,
          defaultValue: 'waiting',
        },
        ticketHash: {
          type: DataTypes.STRING(64),
          allowNull: true,
          defaultValue: null,
          field: 'ticket_hash',
        },
        ticketExpiresAt: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'ticket_expires_at',
        },
        ticketUsedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          defaultValue: null,
          field: 'ticket_used_at',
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
        tableName: 'live_participants',
        modelName: 'LiveParticipant',
      },
    )

    return LiveParticipant
  }

  toSafeJSON() {
    return {
      id: this.id,
      live_id: this.liveId,
      user_id: this.userId,
      guest_name: this.guestName,
      guest_email: this.guestEmail,
      status: this.status,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  toDetailedJSON() {
    return {
      ...this.toSafeJSON(),
      ...(this.user !== undefined
        ? {
            user: this.user
              ? {
                  id: this.user.id,
                  name: this.user.name,
                  email: this.user.email,
                }
              : null,
          }
        : {}),
    }
  }
}
