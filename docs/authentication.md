# Authentication Requirements and Flows

## Overview

This system restricts command execution on eNodeb/GnodeB devices to authenticated System Administrators only. It leverages SSO and/or secure token-based authentication (JWT), with comprehensive audit logging and robust security validation.

---

## Authentication Mechanisms

### 1. Token-Based Authentication (JWT)

- **Login**: Users authenticate via username/password or SSO and receive a JWT.
- **JWT Structure**: Contains user ID (`sub`), username, email, roles, and expiration (`exp`).
- **Token Storage**: JWT is stored in the frontend (localStorage) and sent via `Authorization: Bearer <token>` header.
- **Validation**: Backend validates JWT signature, expiration, and user status on every protected endpoint.

### 2. SSO (Single Sign-On)

- **SSO Flow**:
  - User clicks "Login with SSO" in the frontend.
  - Redirected to the organization's SSO provider.
  - On successful authentication, redirected back with a JWT or session cookie.
- **Integration**: Backend must support SSO provider (e.g., SAML, OAuth2, OIDC) and issue a JWT for the session.

---

## Session and Token Validation

- **Token Validation**:
  - Signature is verified using a secure secret.
  - Expiration (`exp`) is checked; expired tokens are rejected.
  - User existence and `isActive` status are checked in the database.
  - Optionally, token version or revocation can be checked for advanced security.

- **Session Expiry**:
  - Expired tokens require re-authentication.
  - On logout or token tampering, session is invalidated (token removed, session destroyed).

- **Tampered Tokens**:
  - Any signature mismatch or payload tampering results in denied requests and session invalidation.

---

## Authorization

- **System Administrator Role**:
  - Only users with the `SystemAdministrator` role can access command execution endpoints.
  - Role is checked in the JWT and verified against the database.

- **UI Gating**:
  - Frontend hides command execution UI from unauthenticated or unauthorized users.

---

## Audit Logging

- **All command execution attempts are logged**:
  - User ID and username
  - Device ID
  - Command attempted
  - Timestamp
  - Outcome (`success` or `failure`)
  - Message (reason for failure, if any)
- **Logs are immutable and stored in PostgreSQL**.
- **No sensitive information (e.g., passwords, tokens) is logged**.

---

## Error Handling

- **Authentication Failures**:
  - Return clear, non-sensitive error messages (e.g., "Session expired or invalid. Please login.").
  - No stack traces or sensitive details are exposed to the client.

- **Frontend Handling**:
  - On authentication errors, users are redirected to the login page.
  - Session expiration triggers logout and UI update.

---

## Security Best Practices

- All authentication and authorization logic is centralized in middleware/services.
- JWT secrets and session secrets are stored securely (e.g., environment variables).
- All endpoints enforce authentication and authorization.
- Audit logs are tamper-proof and accessible for security reviews.
- System is designed to handle high concurrency and multiple simultaneous sessions.
- Compliance with organizational security and privacy policies.

---

## Example Authentication Flow

1. **User navigates to the command execution UI.**
2. **If not authenticated**:
    - Redirected to login page.
    - Can log in via username/password (token-based) or SSO.
3. **On successful login**:
    - JWT is issued and stored in localStorage.
    - UI updates to show command execution features.
4. **User submits a command**:
    - JWT is sent in the `Authorization` header.
    - Backend validates token, role, and session.
    - If valid and authorized, command is executed and logged.
    - If invalid/expired/tampered, request is denied, session is invalidated, and user is redirected to login.
5. **All attempts are logged for audit.**

---

## API Endpoints

- `POST /api/auth/login` — Token-based login (returns JWT)
- `GET /api/auth/sso` — Initiates SSO login flow
- `POST /api/commands/execute` — Protected command execution endpoint (System Administrators only)

---

## Compliance

- Follows OWASP best practices for authentication and session management.
- No sensitive information is exposed in logs or error messages.
- Designed for GDPR and privacy compliance (no unnecessary user data exposure).

---

## References

- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc7519)
- [Passport.js Documentation](http://www.passportjs.org/)
- [React Context API](https://react.dev/reference/react/createContext)