import winston, { Logger } from 'winston';

/**
 * LoggingService provides centralized, secure, and auditable logging for the backend.
 * It supports audit, error, warning, info, and HTTP logs.
 * All logs are sanitized to avoid leaking sensitive information.
 */
class LoggingService {
  private logger: Logger;

  constructor() {
    // Configure Winston logger
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          ),
        }),
        new winston.transports.File({
          filename: process.env.AUDIT_LOG_FILE || 'logs/audit.log',
          level: 'audit',
          format: winston.format.json(),
        }),
        new winston.transports.File({
          filename: process.env.ERROR_LOG_FILE || 'logs/error.log',
          level: 'error',
          format: winston.format.json(),
        }),
        new winston.transports.File({
          filename: process.env.COMBINED_LOG_FILE || 'logs/combined.log',
          format: winston.format.json(),
        }),
      ],
      levels: {
        error: 0,
        warn: 1,
        info: 2,
        http: 3,
        audit: 4,
        verbose: 5,
        debug: 6,
        silly: 7,
      },
    });

    // Add 'audit' log level if not present
    if (!this.logger.levels['audit']) {
      this.logger.levels['audit'] = 4;
    }
  }

  /**
   * Logs an audit event (e.g., command execution attempt).
   * @param message Event description
   * @param meta Additional metadata (user, device, outcome, etc.)
   */
  public audit(message: string, meta?: Record<string, any>): void {
    this.logger.log('audit', this.sanitize(message), this.sanitize(meta));
  }

  /**
   * Logs an error event.
   * @param message Error description
   * @param meta Additional metadata
   */
  public error(message: string, meta?: Record<string, any>): void {
    this.logger.error(this.sanitize(message), this.sanitize(meta));
  }

  /**
   * Logs a warning event.
   * @param message Warning description
   * @param meta Additional metadata
   */
  public warn(message: string, meta?: Record<string, any>): void {
    this.logger.warn(this.sanitize(message), this.sanitize(meta));
  }

  /**
   * Logs an informational event.
   * @param message Info description
   * @param meta Additional metadata
   */
  public info(message: string, meta?: Record<string, any>): void {
    this.logger.info(this.sanitize(message), this.sanitize(meta));
  }

  /**
   * Logs HTTP requests (used by morgan).
   * @param message HTTP log message
   * @param meta Additional metadata
   */
  public http(message: string, meta?: Record<string, any>): void {
    this.logger.http(this.sanitize(message), this.sanitize(meta));
  }

  /**
   * Sanitizes log messages and metadata to avoid leaking sensitive information.
   * @param input Message or metadata object
   */
  private sanitize(input: any): any {
    if (!input) return input;
    if (typeof input === 'string') {
      // Remove sensitive keywords (e.g., password, token)
      return input.replace(/(password|token|secret|authorization)=\S+/gi, '$1=[REDACTED]');
    }
    if (typeof input === 'object') {
      const sanitized: Record<string, any> = {};
      for (const key in input) {
        if (
          ['password', 'token', 'secret', 'authorization', 'session'].includes(key.toLowerCase())
        ) {
          sanitized[key] = '[REDACTED]';
        } else if (typeof input[key] === 'object') {
          sanitized[key] = this.sanitize(input[key]);
        } else {
          sanitized[key] = input[key];
        }
      }
      return sanitized;
    }
    return input;
  }
}

export const loggingService = new LoggingService();