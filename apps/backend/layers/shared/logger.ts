import pino from 'pino';

const logLevel = process.env.LOG_LEVEL || 'info';

export const logger = pino({
  level: logLevel,
  formatters: {
    level: label => {
      return { level: label.toUpperCase() };
    }
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: process.env.AWS_LAMBDA_FUNCTION_NAME || 'local',
    environment: process.env.NODE_ENV || 'development'
  }
});

export function createContextLogger(context: any) {
  return logger.child({
    requestId: context.requestId || context.awsRequestId,
    functionName: context.functionName,
    functionVersion: context.functionVersion
  });
}
