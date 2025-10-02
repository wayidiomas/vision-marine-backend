import pino from 'pino';
import { config } from '@/config/environment';

const isDevelopment = config.NODE_ENV === 'development';
const isTest = config.NODE_ENV === 'test';

export const logger = pino({
  level: isTest ? 'silent' : config.LOG_LEVEL,
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: isDevelopment ? false : pino.stdTimeFunctions.isoTime,
});