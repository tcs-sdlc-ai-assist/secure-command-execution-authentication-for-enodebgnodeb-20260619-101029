import React, { createContext, useState, useEffect, ReactNode } from 'react';
import jwtDecode, { JwtPayload } from 'jwt-decode';
import axios from 'axios';

// User type for context
export interface AuthUser {
  id: string;
  username: string;
  email: string;
  roles: string[];
}

// Auth context interface
interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
}

// Create context
export const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
});

// Helper: Parse JWT and extract user info
function parseUserFromToken(token: string): AuthUser | null {
  try {
    const decoded = jwtDecode<JwtPayload & AuthUser>(token);
    if (
      typeof decoded === 'object' &&
      decoded.sub &&
      decoded.username &&
      decoded.email &&
      Array.isArray(decoded.roles)
    ) {
      return {
        id: decoded.sub as string,
        username: decoded.username as string,
        email: decoded.email as string,
        roles: decoded.roles as string[],
      };
    }
    return null;
  } catch {
    return null;
  }
}

// Helper: Check if JWT is expired
function isTokenExpired(token: string): boolean {
  try {
    const decoded = jwtDecode<JwtPayload>(token);
    if (!decoded.exp) return true;
    const now = Math.floor(Date.now() / 1000);
    return decoded.exp < now;
  } catch {
    return true;
  }
}

// Persist token in localStorage for session continuity
const TOKEN_KEY = 'auth_token';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * AuthProvider manages authentication state, session expiration, and provides login/logout methods.
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(() =>
    token && !isTokenExpired(token) ? parseUserFromToken(token) : null
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => !!user);

  // Effect: Handle token/session expiration
  useEffect(() => {
    if (token && isTokenExpired(token)) {
      handleLogout();
    } else if (token) {
      setUser(parseUserFromToken(token));
      setIsAuthenticated(true);
      // Optionally: set up token refresh/expiration timer
      const decoded = jwtDecode<JwtPayload>(token);
      if (decoded.exp) {
        const msUntilExpiry = decoded.exp * 1000 - Date.now();
        if (msUntilExpiry > 0) {
          const timeout = setTimeout(() => {
            handleLogout();
          }, msUntilExpiry);
          return () => clearTimeout(timeout);
        }
      }
    } else {
      setUser(null);
      setIsAuthenticated(false);
    }
    // eslint-disable-next-line
  }, [token]);

  // Login: Save token, update user state
  const handleLogin = (newToken: string) => {
    if (!newToken || isTokenExpired(newToken)) {
      handleLogout();
      return;
    }
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(parseUserFromToken(newToken));
    setIsAuthenticated(true);
    // Set default axios header for authenticated requests
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  // Logout: Clear token, user state, and axios header
  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
    delete axios.defaults.headers.common['Authorization'];
  };

  // On mount, set axios header if token is present and valid
  useEffect(() => {
    if (token && !isTokenExpired(token)) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        token,
        login: handleLogin,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};