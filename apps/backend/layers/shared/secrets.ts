import {
  SecretsManagerClient,
  GetSecretValueCommand
} from '@aws-sdk/client-secrets-manager';
import { logger } from './logger.js';

const client = new SecretsManagerClient({
  region: process.env.AWS_REGION || 'us-east-1'
});

const secretCache = new Map<string, { value: string; expiry: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function getSecret(secretName: string): Promise<string> {
  const now = Date.now();
  const cached = secretCache.get(secretName);

  if (cached && cached.expiry > now) {
    logger.debug(`Using cached secret: ${secretName}`);
    return cached.value;
  }

  try {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await client.send(command);

    const secretValue = response.SecretString || '';

    secretCache.set(secretName, {
      value: secretValue,
      expiry: now + CACHE_TTL
    });

    logger.info(`Secret retrieved: ${secretName}`);
    return secretValue;
  } catch (error) {
    logger.error({ error }, `Failed to retrieve secret: ${secretName}`);
    throw new Error(`Secret retrieval failed: ${secretName}`);
  }
}

export async function getJsonSecret<T = any>(secretName: string): Promise<T> {
  const secretString = await getSecret(secretName);
  try {
    return JSON.parse(secretString) as T;
  } catch (error) {
    logger.error({ error }, `Failed to parse JSON secret: ${secretName}`);
    throw new Error(`Invalid JSON in secret: ${secretName}`);
  }
}
