import { Request } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { IUser, User } from '../models/user.model';
import { loggingService } from './logging.service';

/**
 * SessionService handles JWT/session validation, expiration, and invalidation logic.
 * Centralizes all session and token management for security and auditability.
 */
class SessionService {
  private jwtSecret: string;
  private jwtAlgorithms: string[];

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'jwtsecret';
    this.jwtAlgorithms = ['HS256'];
  }

  /**
   * Validates a JWT payload for session validity, expiration, and user status.
   * @param jwtPayload The decoded JWT payload
   * @returns true if valid, false otherwise
   */
  public async validateToken(jwtPayload: JwtPayload): Promise<boolean> {
    if (!jwtPayload || !jwtPayload.sub) {
      return false;
    }

    // Optionally: check for session revocation, user status, etc.
    try {
      const user: IUser | null = await User.findByPk(jwtPayload.sub);
      if (!user || !user.isActive) {
        return false;
      }
      // Optionally: check for token version, issuedAt, etc.
      return true;
    } catch (err: any) {
      loggingService.error('Session validation error', { error: err.message });
      return false;
    }
  }

  /**
   * Verifies a JWT and returns the decoded payload if valid.
   * @param token JWT string
   * @returns Decoded payload or null
   */
  public verifyJWT(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, this.jwtSecret, {
        algorithms: this.jwtAlgorithms,
      }) as JwtPayload;
      return decoded;
    } catch (err: any) {
      loggingService.warn('JWT verification failed', { error: err.message });
      return null;
    }
  }

  /**
   * Invalidates a session based on the request (e.g., on logout or tampered token).
   * For stateless JWT, this may involve blacklisting the token or clearing cookies.
   * @param req Express request object
   */
  public async invalidateSessionFromRequest(req: Request): Promise<void> {
    // For JWT: instruct client to remove token (handled in frontend)
    // For session cookies: destroy session
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          loggingService.warn('Session destruction error', { error: err.message });
        }
      });
    }
    // Optionally: implement JWT blacklist for revoked tokens
  }

  /**
   * Checks if a JWT is expired.
   * @param token JWT string
   * @returns true if expired, false otherwise
   */
  public isTokenExpired(token: string): boolean {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      if (!decoded || !decoded.exp) return true;
      const now = Math.floor(Date.now() / 1000);
      return decoded.exp < now;
    } catch {
      return true;
    }
  }
}

export const sessionService = new SessionService();