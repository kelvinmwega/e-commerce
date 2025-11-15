import { MongoClient, Db } from 'mongodb';
import { getJsonSecret } from './secrets.js';
import { logger } from './logger.js';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

interface MongoDBCredentials {
  host: string;
  username: string;
  password: string;
  database: string;
}

export async function getMongoClient(): Promise<Db> {
  if (cachedDb && cachedClient) {
    logger.info('Using cached MongoDB connection');
    return cachedDb;
  }

  try {
    // Get the secret ARN from environment variable
    const secretArn = process.env.MONGODB_URI_SECRET;
    if (!secretArn) {
      logger.error('MONGODB_URI_SECRET environment variable not set');
      throw new Error('MONGODB_URI_SECRET environment variable not set');
    }

    logger.info(
      { secretArn },
      'Retrieving MongoDB credentials from Secrets Manager'
    );
    const credentials = await getJsonSecret<MongoDBCredentials>(secretArn);

    // Validate credentials
    if (
      !credentials.host ||
      !credentials.username ||
      !credentials.password ||
      !credentials.database
    ) {
      logger.error('Invalid MongoDB credentials format in secret');
      throw new Error('Invalid MongoDB credentials: missing required fields');
    }

    // URL-encode the password to handle special characters
    const encodedPassword = encodeURIComponent(credentials.password);

    // Construct MongoDB URI with encoded password
    const mongoUri = `mongodb+srv://${credentials.username}:${encodedPassword}@${credentials.host}/${credentials.database}?retryWrites=true&w=majority`;

    logger.info('Connecting to MongoDB...');
    cachedClient = new MongoClient(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000
    });

    await cachedClient.connect();
    logger.info('MongoDB client connected, selecting database');

    cachedDb = cachedClient.db('carparts');

    // Test the connection
    await cachedDb.command({ ping: 1 });

    logger.info('MongoDB connection established and verified');
    return cachedDb;
  } catch (error) {
    logger.error(
      {
        error: error instanceof Error ? error.message : String(error),
        errorName: error instanceof Error ? error.name : 'Unknown',
        stack: error instanceof Error ? error.stack : undefined
      },
      'Failed to connect to MongoDB'
    );

    // Clean up on error
    if (cachedClient) {
      try {
        await cachedClient.close();
      } catch (closeError) {
        logger.error({ closeError }, 'Error closing failed MongoDB connection');
      }
      cachedClient = null;
      cachedDb = null;
    }

    throw new Error('Database connection failed');
  }
}

export async function closeConnection(): Promise<void> {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
    logger.info('MongoDB connection closed');
  }
}
