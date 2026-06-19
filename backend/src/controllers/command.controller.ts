import { Request, Response, NextFunction } from 'express';
import { loggingService } from '../services/logging.service';
import { CommandExecutionLog } from '../models/commandExecutionLog.model';
import { IUser } from '../models/user.model';

/**
 * Controller for command execution on eNodeb/GnodeB devices.
 * All endpoints are protected by authentication and authorization middleware.
 */
class CommandController {
  /**
   * POST /api/commands/execute
   * Executes a command on a device. Only accessible to authenticated System Administrators.
   * Logs all attempts for audit purposes.
   */
  public async executeCommand(req: Request, res: Response, next: NextFunction): Promise<void> {
    const user = req.user as IUser;
    const { deviceId, command } = req.body;

    // Validate input
    if (!deviceId || !command || typeof command !== 'string') {
      await this.logAttempt(user, deviceId, command, 'failure', 'Invalid input');
      res.status(400).json({ error: 'Invalid request. Device and command are required.' });
      return;
    }

    try {
      // Security: Only allow whitelisted commands (example)
      const allowedCommands = ['status', 'restart', 'update']; // Should be loaded from config or DB
      if (!allowedCommands.includes(command)) {
        await this.logAttempt(user, deviceId, command, 'failure', 'Command not allowed');
        res.status(403).json({ error: 'Command not permitted.' });
        return;
      }

      // Simulate command execution (replace with real device integration)
      const executionResult = await this.simulateDeviceCommand(deviceId, command);

      await this.logAttempt(user, deviceId, command, 'success', 'Command executed');

      res.status(200).json({
        message: 'Command executed successfully.',
        result: executionResult,
      });
    } catch (err: any) {
      // Log failure
      await this.logAttempt(user, deviceId, command, 'failure', 'Execution error');
      loggingService.error('Command execution error', {
        userId: user.id,
        deviceId,
        command,
        error: err.message,
      });
      res.status(500).json({ error: 'Failed to execute command.' });
    }
  }

  /**
   * Simulates device command execution.
   * Replace this with real device integration logic.
   */
  private async simulateDeviceCommand(deviceId: string, command: string): Promise<any> {
    // Simulate delay and result
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ deviceId, command, status: 'ok', timestamp: new Date().toISOString() });
      }, 300);
    });
  }

  /**
   * Logs all command execution attempts for audit.
   */
  private async logAttempt(
    user: IUser,
    deviceId: string,
    command: string,
    outcome: 'success' | 'failure',
    message: string
  ): Promise<void> {
    try {
      await CommandExecutionLog.create({
        userId: user.id,
        username: user.username,
        deviceId,
        command,
        outcome,
        message,
        timestamp: new Date(),
      });
      loggingService.audit('Command execution attempt', {
        userId: user.id,
        username: user.username,
        deviceId,
        command,
        outcome,
        message,
      });
    } catch (err: any) {
      loggingService.error('Failed to log command execution attempt', {
        userId: user.id,
        deviceId,
        command,
        outcome,
        error: err.message,
      });
    }
  }
}

export const commandController = new CommandController();