export interface User {
  _id: string;
  name: string;
  email: string;
  about?: string;
  role: number; // 0 = user, 1 = admin
  history: string[]; // Purchase history (array of order IDs)
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface SignUpData {
  name: string;
  email: string;
  password: string;
  about?: string; // Optional bio/description field
  role?: number; // 0 = user (default), 1 = admin - set on backend for security
}

export interface AuthToken {
  token: string;
  user: User;
}
