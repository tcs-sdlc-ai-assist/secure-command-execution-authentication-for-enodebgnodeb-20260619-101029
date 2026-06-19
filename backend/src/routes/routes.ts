import { Router } from 'express';
import { commandController } from '../controllers/command.controller';
import { authenticateAdmin } from '../middleware/auth.middleware';

const router = Router();

/**
 * @route POST /api/commands/execute
 * @desc Execute a command on a device (System Administrators only)
 * @access Protected (System Administrator)
 */
router.post('/commands/execute', authenticateAdmin, (req, res, next) =>
  commandController.executeCommand(req, res, next)
);

// Additional routes can be defined here, applying authentication middleware as needed.

export default router;