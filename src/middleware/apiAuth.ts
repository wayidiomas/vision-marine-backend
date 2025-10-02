import { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from '@/services/authService';
import { AppError } from '@/middleware/errorHandler';
import { config } from '@/config/environment';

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
 * Middleware de autenticação dupla:
 * 1. Valida API Key geral (vision-marine-api-key)
 * 2. Valida JWT token do usuário (supabase-key-user)
 */
export async function authenticateRequest(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // 1. Validar API Key geral
    const apiKey = request.headers['vision-marine-api-key'] as string;

    if (!apiKey) {
      throw new AppError('Missing API key header: vision-marine-api-key', 401, 'MISSING_API_KEY');
    }

    if (apiKey !== config.VISION_MARINE_API_KEY) {
      throw new AppError('Invalid API key', 401, 'INVALID_API_KEY');
    }

    // 2. Validar JWT Token do usuário
    const userToken = request.headers['supabase-key-user'] as string;

    if (!userToken) {
      throw new AppError('Missing user token header: supabase-key-user', 401, 'MISSING_USER_TOKEN');
    }

    // Validar JWT token com Supabase
    const supabaseUser = await authService.validateToken(userToken);

    // Buscar perfil de negócio do usuário
    const userProfile = await authService.getUserProfile(supabaseUser.id);

    // Anexar dados do usuário ao request
    request.user = userProfile.user;

    // Track session activity (non-blocking)
    authService.createSession({
      usuario_id: supabaseUser.id,
      device_info: {
        user_agent: request.headers['user-agent'] || 'Unknown',
        ip_address: request.ip,
      },
      ip_address: request.ip,
      login_method: 'jwt_api',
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
 * Middleware apenas para API Key (sem usuário específico)
 * Para endpoints que não precisam de usuário logado
 */
export async function validateApiKey(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const apiKey = request.headers['vision-marine-api-key'] as string;

    if (!apiKey) {
      throw new AppError('Missing API key header: vision-marine-api-key', 401, 'MISSING_API_KEY');
    }

    if (apiKey !== config.VISION_MARINE_API_KEY) {
      throw new AppError('Invalid API key', 401, 'INVALID_API_KEY');
    }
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
      code: 'API_KEY_VALIDATION_FAILED',
      message: 'API key validation failed',
      statusCode: 401,
    });
  }
}

/**
 * Middleware que valida apenas o JWT do usuário (para endpoints internos)
 * Usado quando a API key já foi validada em nível superior
 */
export async function validateUserToken(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const userToken = request.headers['supabase-key-user'] as string;

    if (!userToken) {
      throw new AppError('Missing user token header: supabase-key-user', 401, 'MISSING_USER_TOKEN');
    }

    // Validar JWT token com Supabase
    const supabaseUser = await authService.validateToken(userToken);

    // Buscar perfil de negócio do usuário
    const userProfile = await authService.getUserProfile(supabaseUser.id);

    // Anexar dados do usuário ao request
    request.user = userProfile.user;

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
      code: 'USER_TOKEN_VALIDATION_FAILED',
      message: 'User token validation failed',
      statusCode: 401,
    });
  }
}