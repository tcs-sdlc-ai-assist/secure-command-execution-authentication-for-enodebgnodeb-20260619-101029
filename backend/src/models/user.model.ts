import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

/**
 * Interface for User attributes.
 */
export interface IUser {
  id: string;
  username: string;
  email: string;
  roles: string[]; // e.g., ['SystemAdministrator']
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Interface for User creation attributes.
 */
interface IUserCreationAttributes extends Optional<IUser, 'id' | 'roles' | 'isActive'> {}

/**
 * Sequelize User model definition.
 */
export class User extends Model<IUser, IUserCreationAttributes> implements IUser {
  public id!: string;
  public username!: string;
  public email!: string;
  public roles!: string[];
  public isActive!: boolean;

  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

/**
 * Initializes the User model.
 * @param sequelize Sequelize instance
 */
export function initUserModel(sequelize: Sequelize): typeof User {
  User.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      username: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true,
      },
      email: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      roles: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
        defaultValue: [],
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      tableName: 'users',
      indexes: [
        { fields: ['username'], unique: true },
        { fields: ['email'], unique: true },
      ],
      timestamps: true,
    }
  );

  return User;
}