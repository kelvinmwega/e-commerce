import {
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  Context
} from 'aws-lambda';
import middy from '@middy/core';
import httpErrorHandler from '@middy/http-error-handler';

import { getMongoClient } from '@layer/db-client';
import { ok } from '@layer/http';
import { createContextLogger } from '@layer/logger';

const baseHandler = async (
  _event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const log = createContextLogger(context);

  log.info('Health check request received');

  try {
    const startTime = Date.now();

    // Check database connection
    const db = await getMongoClient();
    await db.command({ ping: 1 });

    const dbLatency = Date.now() - startTime;

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'car-parts-api',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'production',
      checks: {
        database: {
          status: 'up',
          latency: `${dbLatency}ms`
        },
        lambda: {
          status: 'up',
          functionName: context.functionName,
          memoryLimit: `${context.memoryLimitInMB}MB`
        }
      }
    };

    log.info({ dbLatency }, 'Health check completed');

    return ok(health);
  } catch (error) {
    log.error({ error }, 'Health check failed');

    const health = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'car-parts-api',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'production',
      checks: {
        database: {
          status: 'down',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        lambda: {
          status: 'up',
          functionName: context.functionName,
          memoryLimit: `${context.memoryLimitInMB}MB`
        }
      }
    };

    // Return as a proper response object with 503 status
    return {
      statusCode: 503,
      headers: {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block'
      },
      body: JSON.stringify({
        success: false,
        data: health
      })
    };
  }
};

export const handler = middy(baseHandler).use(httpErrorHandler());
