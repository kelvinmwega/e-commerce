/**
 * User domain types
 */

export enum UserRole {
  USER = 0,
  ADMIN = 1
}

export interface User {
  _id: string;
  name: string;
  email: string;
  password: string; // Hashed
  role: UserRole;
  about?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type UserPublic = Omit<User, 'password'>;

export interface SignUpData {
  name: string;
  email: string;
  password: string;
  about?: string;
}

export interface SignInData {
  email: string;
  password: string;
}
