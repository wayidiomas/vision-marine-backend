import { FastifyRequest, FastifyReply } from 'fastify';
import { callFunction } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';

/**
 * Permission-based authorization middleware using database RLS functions
 */
export function requirePermission(recurso: string, acao: string) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    try {
      // Extract target empresa_id from request params or body if applicable
      const targetEmpresaId = getTargetEmpresaId(request);

      // Check permission using database function
      const hasPermission = await callFunction<boolean>('check_user_permission', {
        p_recurso: recurso,
        p_acao: acao,
        p_target_empresa_id: targetEmpresaId,
      });

      if (!hasPermission) {
        throw new AppError(
          `Insufficient permissions for ${acao} on ${recurso}`,
          403,
          'INSUFFICIENT_PERMISSIONS'
        );
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      console.error('Permission check failed:', error);
      throw new AppError('Permission check failed', 500, 'PERMISSION_CHECK_ERROR');
    }
  };
}

/**
 * Check if user is super admin
 */
export function requireSuperAdmin() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    try {
      const isSuperAdmin = await callFunction<boolean>('is_super_admin');

      if (!isSuperAdmin) {
        throw new AppError('Super admin access required', 403, 'SUPER_ADMIN_REQUIRED');
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      console.error('Super admin check failed:', error);
      throw new AppError('Permission check failed', 500, 'PERMISSION_CHECK_ERROR');
    }
  };
}

/**
 * Check if user is admin of their company
 */
export function requireCompanyAdmin() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    try {
      const isAdminEmpresa = await callFunction<boolean>('is_admin_empresa');

      if (!isAdminEmpresa) {
        throw new AppError('Company admin access required', 403, 'COMPANY_ADMIN_REQUIRED');
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      console.error('Company admin check failed:', error);
      throw new AppError('Permission check failed', 500, 'PERMISSION_CHECK_ERROR');
    }
  };
}

/**
 * Extract target empresa_id from request context
 * Checks params, query, and body for empresa_id or related fields
 */
function getTargetEmpresaId(request: FastifyRequest): string | undefined {
  const params = request.params as any;
  const query = request.query as any;
  const body = request.body as any;

  // Try different possible field names
  return (
    params?.empresa_id ||
    params?.empresaId ||
    query?.empresa_id ||
    query?.empresaId ||
    body?.empresa_id ||
    body?.empresaId ||
    request.user?.empresa_id // Fallback to user's own company
  );
}

/**
 * Middleware to validate B2B business rules
 */
export function validateB2BRules() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const body = request.body as any;

    // Only validate if request includes empresa_id and tipo_usuario
    if (!body?.empresa_id || !body?.tipo_usuario) {
      return; // Skip validation for requests that don't involve B2B rules
    }

    try {
      const isValid = await callFunction<boolean>('validate_b2b_rules', {
        p_usuario_id: request.user.id,
        p_empresa_id: body.empresa_id,
        p_tipo_usuario: body.tipo_usuario,
      });

      if (!isValid) {
        throw new AppError('B2B business rules validation failed', 400, 'B2B_RULES_VIOLATION');
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      console.error('B2B rules validation failed:', error);
      throw new AppError('Business rules validation failed', 500, 'B2B_VALIDATION_ERROR');
    }
  };
}

/**
 * Common permissions for different resources
 */
export const Permissions = {
  // User management
  USERS_CREATE: requirePermission('usuarios', 'create'),
  USERS_READ: requirePermission('usuarios', 'read'),
  USERS_UPDATE: requirePermission('usuarios', 'update'),
  USERS_DELETE: requirePermission('usuarios', 'delete'),

  // Company management
  COMPANIES_CREATE: requirePermission('empresas', 'create'),
  COMPANIES_READ: requirePermission('empresas', 'read'),
  COMPANIES_UPDATE: requirePermission('empresas', 'update'),
  COMPANIES_DELETE: requirePermission('empresas', 'delete'),

  // Role management
  ROLES_CREATE: requirePermission('roles', 'create'),
  ROLES_READ: requirePermission('roles', 'read'),
  ROLES_UPDATE: requirePermission('roles', 'update'),
  ROLES_DELETE: requirePermission('roles', 'delete'),

  // Audit logs
  AUDIT_READ: requirePermission('audit_log', 'read'),

  // Reports
  REPORTS_READ: requirePermission('relatorios', 'read'),
  REPORTS_CREATE: requirePermission('relatorios', 'create'),
} as const;