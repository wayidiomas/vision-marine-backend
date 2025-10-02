import { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from '@/services/authService';
import { AppError } from '@/middleware/errorHandler';

// Extended request interface to include user data
declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      nome: string;
      tipo_usuario: string;
      empresa_id?: string;
      role?: {
        nome: string;
        nivel_acesso: number;
        permissoes: any;
      };
    };
  }
}

/**
 * Authentication middleware that validates Supabase JWT tokens
 * and attaches user data to the request object
 */
export async function authenticateUser(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError('Missing or invalid authorization header', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.replace('Bearer ', '');

    // Validate token with Supabase
    const supabaseUser = await authService.validateToken(token);

    // Get user business profile
    const userProfile = await authService.getUserProfile(supabaseUser.id);

    // Attach user data to request
    request.user = userProfile.user;

    // Track session activity (non-blocking)
    authService.createSession({
      usuario_id: supabaseUser.id,
      device_info: {
        user_agent: request.headers['user-agent'] || 'Unknown',
        ip_address: request.ip,
      },
      ip_address: request.ip,
      login_method: 'jwt',
    }).catch(console.error);

    // Update last activity (non-blocking)
    authService.updateLastLogin(supabaseUser.id).catch(console.error);

  } catch (error) {
    if (error instanceof AppError) {
      reply.code(error.statusCode).send({
        code: error.code,
        message: error.message,
        statusCode: error.statusCode,
      });
      return;
    }

    reply.code(401).send({
      code: 'AUTHENTICATION_FAILED',
      message: 'Authentication failed',
      statusCode: 401,
    });
  }
}

/**
 * Authorization middleware that checks if user has required permissions
 */
export function requireRole(...allowedRoles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    if (!allowedRoles.includes(request.user.tipo_usuario)) {
      throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
    }
  };
}

/**
 * Authorization middleware that checks access level
 */
export function requireAccessLevel(minLevel: number) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user?.role) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    if (request.user.role.nivel_acesso < minLevel) {
      throw new AppError('Insufficient access level', 403, 'FORBIDDEN');
    }
  };
}

/**
 * Authorization middleware for company-specific resources
 */
export function requireCompanyAccess() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    // Super admins can access everything
    if (request.user.tipo_usuario === 'super_admin') {
      return;
    }

    // Company users must have empresa_id
    if (!request.user.empresa_id) {
      throw new AppError('Company association required', 403, 'FORBIDDEN');
    }
  };
}