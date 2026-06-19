import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { sessionService } from '../services/session.service';
import { loggingService } from '../services/logging.service';
import { IUser } from '../models/user.model';

/**
 * Middleware to enforce authentication and System Administrator authorization.
 * Validates JWT or SSO session, checks user role, and handles errors securely.
 */
export const authenticateAdmin = (req: Request, res: Response, next: NextFunction) => {
  // Use Passport JWT strategy for authentication
  passport.authenticate('jwt', { session: false }, async (err, user: IUser, info) => {
    if (err) {
      loggingService.warn('Authentication error', {
        path: req.path,
        method: req.method,
        error: err.message,
      });
      return res.status(401).json({ error: 'Authentication failed. Please login again.' });
    }

    if (!user) {
      // Token invalid/expired/tampered or user not found
      loggingService.info('Unauthenticated access attempt', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        reason: info && info.message ? info.message : 'No user found',
      });
      // Invalidate session if possible
      await sessionService.invalidateSessionFromRequest(req);
      return res.status(401).json({ error: 'Session expired or invalid. Please login.' });
    }

    // Check if user is a System Administrator
    if (!user.roles || !user.roles.includes('SystemAdministrator')) {
      loggingService.warn('Unauthorized command execution attempt', {
        userId: user.id,
        username: user.username,
        path: req.path,
        method: req.method,
      });
      return res.status(403).json({ error: 'You do not have permission to execute this command.' });
    }

    // Attach user to request for downstream handlers
    req.user = user;
    next();
  })(req, res, next);
};

/**
 * Middleware to enforce authentication for any authenticated user (not just admin).
 * Used for endpoints that require login but not admin privileges.
 */
export const authenticateUser = (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate('jwt', { session: false }, async (err, user: IUser, info) => {
    if (err) {
      loggingService.warn('Authentication error', {
        path: req.path,
        method: req.method,
        error: err.message,
      });
      return res.status(401).json({ error: 'Authentication failed. Please login again.' });
    }

    if (!user) {
      loggingService.info('Unauthenticated access attempt', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        reason: info && info.message ? info.message : 'No user found',
      });
      await sessionService.invalidateSessionFromRequest(req);
      return res.status(401).json({ error: 'Session expired or invalid. Please login.' });
    }

    req.user = user;
    next();
  })(req, res, next);
};