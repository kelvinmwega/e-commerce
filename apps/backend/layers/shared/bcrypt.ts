import bcryptjs from 'bcryptjs';
import { logger } from './logger.js';

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  try {
    return await bcryptjs.hash(password, SALT_ROUNDS);
  } catch (error) {
    logger.error({ error }, 'Password hashing failed');
    throw new Error('Password hashing failed');
  }
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  try {
    return await bcryptjs.compare(password, hash);
  } catch (error) {
    logger.error({ error }, 'Password comparison failed');
    return false;
  }
}
