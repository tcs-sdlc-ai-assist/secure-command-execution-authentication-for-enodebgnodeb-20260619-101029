import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { User, initUserModel } from '../src/models/user.model';
import { CommandExecutionLog, initCommandExecutionLogModel } from '../src/models/commandExecutionLog.model';
import { Sequelize } from 'sequelize';

const sequelize = new Sequelize('sqlite::memory:', { logging: false });

describe('Command Execution Endpoint Security and Logging', () => {
  let adminUser: any;
  let adminToken: string;

  beforeAll(async () => {
    // Initialize models
    initUserModel(sequelize);
    initCommandExecutionLogModel(sequelize);
    await sequelize.sync({ force: true });

    // Create a System Administrator user
    adminUser = await User.create({
      username: 'admin2',
      email: 'admin2@example.com',
      roles: ['SystemAdministrator'],
      isActive: true,
    });

    // Generate valid JWT for admin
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
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('should log successful command execution attempts', async () => {
    const res = await request(app)
      .post('/api/commands/execute')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deviceId: 'dev2', command: 'status' });

    expect(res.status).toBe(200);
    expect(res.body.result).toBeDefined();

    // Check that the log was created
    const logs = await CommandExecutionLog.findAll({ where: { userId: adminUser.id, deviceId: 'dev2', command: 'status' } });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].outcome).toBe('success');
  });

  it('should log failed command execution attempts (invalid command)', async () => {
    const res = await request(app)
      .post('/api/commands/execute')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deviceId: 'dev2', command: 'rm -rf /' }); // Not allowed

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/not permitted/i);

    // Check that the log was created with failure
    const logs = await CommandExecutionLog.findAll({ where: { userId: adminUser.id, deviceId: 'dev2', command: 'rm -rf /' } });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].outcome).toBe('failure');
  });

  it('should log failed command execution attempts (missing input)', async () => {
    const res = await request(app)
      .post('/api/commands/execute')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deviceId: '', command: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid request/i);

    // Check that the log was created with failure
    const logs = await CommandExecutionLog.findAll({ where: { userId: adminUser.id, command: '' } });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].outcome).toBe('failure');
  });

  it('should not expose sensitive information in error messages', async () => {
    // Simulate a request with a valid token but force an error (e.g., by sending a very long command)
    const res = await request(app)
      .post('/api/commands/execute')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deviceId: 'dev2', command: 'a'.repeat(1000) });

    // Should not leak stack traces or sensitive info
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.error).not.toMatch(/error:|stack|jwt|sql|trace/i);
  });

  it('should log all attempts for audit (success and failure)', async () => {
    const logs = await CommandExecutionLog.findAll({ where: { userId: adminUser.id } });
    // There should be at least as many logs as test cases above
    expect(logs.length).toBeGreaterThanOrEqual(3);
    // Each log should have outcome and timestamp
    logs.forEach((log) => {
      expect(log.outcome).toMatch(/success|failure/);
      expect(log.timestamp).toBeInstanceOf(Date);
    });
  });
});