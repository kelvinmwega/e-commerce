import jwt from 'jsonwebtoken';
import { getSecret } from './secrets.js';
import { logger } from './logger.js';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

let jwtSecret: string | null = null;

async function getJwtSecret(): Promise<string> {
  if (jwtSecret) {
    return jwtSecret;
  }

  try {
    // Get the secret ARN from environment variable
    const secretArn = process.env.JWT_SECRET_ARN;
    if (!secretArn) {
      throw new Error('JWT_SECRET_ARN environment variable not set');
    }

    jwtSecret = await getSecret(secretArn);
    return jwtSecret;
  } catch (error) {
    logger.error({ error }, 'Failed to retrieve JWT secret');
    throw new Error('JWT configuration error');
  }
}

export async function signToken(
  payload: Omit<JwtPayload, 'iat' | 'exp'>
): Promise<string> {
  const secret = await getJwtSecret();

  return jwt.sign(payload, secret, {
    expiresIn: '7d',
    issuer: 'car-parts-api'
  });
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const secret = await getJwtSecret();
    const decoded = jwt.verify(token, secret, {
      issuer: 'car-parts-api'
    }) as JwtPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logger.warn({ error: error.message }, 'Invalid JWT token');
    } else if (error instanceof jwt.TokenExpiredError) {
      logger.warn({ error: 'JWT token expired' });
    } else {
      logger.error({ error }, 'JWT verification error');
    }
    return null;
  }
}

export function extractTokenFromHeader(
  authHeader: string | undefined
): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
