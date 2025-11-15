import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: number;
    } & DefaultSession['user'];
    accessToken: string;
  }

  interface User {
    role: number;
    accessToken: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: number;
    accessToken: string;
  }
}
