/**
 * Authentication types
 */

import { UserPublic, UserRole } from './user';

export interface AuthResponse {
  success: boolean;
  token: string;
  user: UserPublic;
  message?: string;
}

export interface JWTPayload {
  sub: string; // User ID
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface Session {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  accessToken: string;
  expires: string;
}
