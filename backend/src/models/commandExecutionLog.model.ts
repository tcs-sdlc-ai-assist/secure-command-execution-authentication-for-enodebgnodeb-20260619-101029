import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

/**
 * Interface for CommandExecutionLog attributes.
 */
export interface ICommandExecutionLog {
  id: string;
  userId: string;
  username: string;
  deviceId: string;
  command: string;
  outcome: 'success' | 'failure';
  message: string;
  timestamp: Date;
}

/**
 * Interface for CommandExecutionLog creation attributes.
 */
interface ICommandExecutionLogCreationAttributes
  extends Optional<ICommandExecutionLog, 'id' | 'timestamp'> {}

/**
 * Sequelize CommandExecutionLog model definition.
 * Stores all command execution attempts for auditability.
 */
export class CommandExecutionLog
  extends Model<ICommandExecutionLog, ICommandExecutionLogCreationAttributes>
  implements ICommandExecutionLog
{
  public id!: string;
  public userId!: string;
  public username!: string;
  public deviceId!: string;
  public command!: string;
  public outcome!: 'success' | 'failure';
  public message!: string;
  public timestamp!: Date;
}

/**
 * Initializes the CommandExecutionLog model.
 * @param sequelize Sequelize instance
 */
export function initCommandExecutionLogModel(sequelize: Sequelize): typeof CommandExecutionLog {
  CommandExecutionLog.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      username: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      deviceId: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      command: {
        type: DataTypes.STRING(128),
        allowNull: false,
      },
      outcome: {
        type: DataTypes.ENUM('success', 'failure'),
        allowNull: false,
      },
      message: {
        type: DataTypes.STRING(256),
        allowNull: false,
      },
      timestamp: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      tableName: 'command_execution_logs',
      indexes: [
        { fields: ['userId'] },
        { fields: ['deviceId'] },
        { fields: ['timestamp'] },
      ],
      timestamps: false,
      // Optionally, add paranoid: true for soft deletes
    }
  );

  return CommandExecutionLog;
}