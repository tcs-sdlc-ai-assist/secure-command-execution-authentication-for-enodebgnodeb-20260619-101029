import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import passport from 'passport';
import session from 'express-session';
import { Strategy as JwtStrategy, ExtractJwt, VerifiedCallback } from 'passport-jwt';
import dotenv from 'dotenv';
import routes from './routes/routes';
import { User, IUser } from './models/user.model';
import { sessionService } from './services/session.service';
import { loggingService } from './services/logging.service';

// Load environment variables from .env file
dotenv.config();

const app: Application = express();

// Middleware: Security headers
app.use(helmet());

// Middleware: CORS (configure as needed)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);

// Middleware: Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware: HTTP request logging
app.use(
  morgan('combined', {
    stream: {
      write: (message: string) => loggingService.http(message.trim()),
    },
  })
);

// Session configuration (for SSO or session-based auth)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'supersecret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60, // 1 hour
      sameSite: 'lax',
    },
  })
);

// Passport.js JWT Strategy setup
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET || 'jwtsecret',
      algorithms: ['HS256'],
      ignoreExpiration: false,
    },
    async (jwtPayload: any, done: VerifiedCallback) => {
      try {
        // Validate session and user
        const isValid = await sessionService.validateToken(jwtPayload);
        if (!isValid) {
          return done(null, false, { message: 'Invalid or expired token.' });
        }
        const user: IUser | null = await User.findById(jwtPayload.sub);
        if (!user) {
          return done(null, false, { message: 'User not found.' });
        }
        return done(null, user);
      } catch (err) {
        return done(err, false);
      }
    }
  )
);

app.use(passport.initialize());

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main API routes
app.use('/api', routes);

// Global error handler
app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  // Log error (without leaking sensitive info)
  loggingService.error('Unhandled error', {
    path: req.path,
    method: req.method,
    user: req.user ? (req.user as IUser).id : undefined,
    error: err.message,
  });

  // Sanitize error message for client
  const status = err.status || 500;
  const message =
    status === 401
      ? 'Authentication required or session expired.'
      : status === 403
      ? 'You do not have permission to perform this action.'
      : 'An unexpected error occurred.';

  res.status(status).json({ error: message });
});

export default app;