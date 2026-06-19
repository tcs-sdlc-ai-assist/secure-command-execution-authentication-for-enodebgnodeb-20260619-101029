import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { User, initUserModel } from '../src/models/user.model';
import { Sequelize } from 'sequelize';
import { sessionService } from '../src/services/session.service';

const sequelize = new Sequelize('sqlite::memory:', { logging: false });

describe('Authentication Middleware', () => {
  let adminUser: any;
  let normalUser: any;
  let adminToken: string;
  let userToken: string;
  let expiredToken: string;
  let tamperedToken: string;

  beforeAll(async () => {
    // Initialize models
    initUserModel(sequelize);
    await sequelize.sync({ force: true });

    // Create users
    adminUser = await User.create({
      username: 'admin1',
      email: 'admin1@example.com',
      roles: ['SystemAdministrator'],
      isActive: true,
    });

    normalUser = await User.create({
      username: 'user1',
      email: 'user1@example.com',
      roles: ['User'],
      isActive: true,
    });

    // Generate valid JWTs
    adminToken = jwt.sign(
      {
        sub: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        roles: adminUser.roles,
      },
      process.env.JWT_SECRET || 'jwtsecret',
      { expiresIn: '1h' }
    );

    userToken = jwt.sign(
      {
        sub: normalUser.id,
        username: normalUser.username,
        email: normalUser.email,
        roles: normalUser.roles,
      },
      process.env.JWT_SECRET || 'jwtsecret',
      { expiresIn: '1h' }
    );

    // Expired token
    expiredToken = jwt.sign(
      {
        sub: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        roles: adminUser.roles,
      },
      process.env.JWT_SECRET || 'jwtsecret',
      { expiresIn: -10 } // Expired 10 seconds ago
    );

    // Tampered token (change payload after signing)
    const validPayload = {
      sub: adminUser.id,
      username: adminUser.username,
      email: adminUser.email,
      roles: adminUser.roles,
    };
    const validToken = jwt.sign(validPayload, process.env.JWT_SECRET || 'jwtsecret', {
      expiresIn: '1h',
    });
    const parts = validToken.split('.');
    // Tamper with payload
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...validPayload, username: 'hacker' })
    ).toString('base64url');
    tamperedToken = [parts[0], tamperedPayload, parts[2]].join('.');
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('Accessing protected command execution endpoint', () => {
    it('should deny access to unauthenticated users', async () => {
      const res = await request(app)
        .post('/api/commands/execute')
        .send({ deviceId: 'dev1', command: 'status' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/login/i);
    });

    it('should deny access to users without SystemAdministrator role', async () => {
      const res = await request(app)
        .post('/api/commands/execute')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ deviceId: 'dev1', command: 'status' });
      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/permission/i);
    });

    it('should allow access to authenticated System Administrators', async () => {
      const res = await request(app)
        .post('/api/commands/execute')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ deviceId: 'dev1', command: 'status' });
      expect(res.status).toBe(200);
      expect(res.body.result).toBeDefined();
    });

    it('should deny access with expired token', async () => {
      const res = await request(app)
        .post('/api/commands/execute')
        .set('Authorization', `Bearer ${expiredToken}`)
        .send({ deviceId: 'dev1', command: 'status' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/expired/i);
    });

    it('should deny access with tampered token', async () => {
      const res = await request(app)
        .post('/api/commands/execute')
        .set('Authorization', `Bearer ${tamperedToken}`)
        .send({ deviceId: 'dev1', command: 'status' });
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('should invalidate session on invalid token', async () => {
      // Simulate session with invalid token
      const req: any = {
        session: {
          destroy: jest.fn(),
        },
      };
      await sessionService.invalidateSessionFromRequest(req as any);
      expect(req.session.destroy).toHaveBeenCalled();
    });
  });
});