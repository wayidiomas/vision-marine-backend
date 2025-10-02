import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

export class AppError extends Error implements ApiError {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = 'INTERNAL_SERVER_ERROR',
    details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  const requestId = request.id;

  // Log the error
  request.log.error({
    error,
    requestId,
    url: request.url,
    method: request.method,
  }, 'Request error');

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    void reply.status(400).send({
      code: 'VALIDATION_ERROR',
      error: 'Validation Failed',
      message: 'The provided data is invalid',
      details: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message,
        code: err.code,
      })),
      statusCode: 400,
      requestId,
    });
    return;
  }

  // Handle custom application errors
  if (error instanceof AppError) {
    void reply.status(error.statusCode).send({
      code: error.code,
      error: getErrorTitle(error.statusCode),
      message: error.message,
      details: error.details,
      statusCode: error.statusCode,
      requestId,
    });
    return;
  }

  // Handle Fastify errors
  if (error.statusCode) {
    void reply.status(error.statusCode).send({
      code: error.code || getErrorCode(error.statusCode),
      error: getErrorTitle(error.statusCode),
      message: error.message || 'An error occurred',
      statusCode: error.statusCode,
      requestId,
    });
    return;
  }

  // Handle unknown errors
  void reply.status(500).send({
    code: 'INTERNAL_SERVER_ERROR',
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    statusCode: 500,
    requestId,
  });
}

function getErrorTitle(statusCode: number): string {
  const titles: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    402: 'Payment Required',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    409: 'Conflict',
    422: 'Unprocessable Entity',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
  };

  return titles[statusCode] || 'Error';
}

function getErrorCode(statusCode: number): string {
  const codes: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    402: 'PAYMENT_REQUIRED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    405: 'METHOD_NOT_ALLOWED',
    409: 'CONFLICT',
    422: 'UNPROCESSABLE_ENTITY',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_SERVER_ERROR',
    502: 'BAD_GATEWAY',
    503: 'SERVICE_UNAVAILABLE',
  };

  return codes[statusCode] || 'ERROR';
}