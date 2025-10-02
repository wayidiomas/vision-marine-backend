import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { authController } from '@/controllers/authController';
import { registerSchema } from '@/models/authSchemas';
import { authenticateRequest, validateApiKey } from '@/middleware/apiAuth';
import { requireRole, requireAccessLevel } from '@/middleware/auth';

export async function authRoutes(
  server: FastifyInstance,
  options: FastifyPluginOptions
): Promise<void> {
  // Register auth middleware as a decorator
  server.decorate('authenticate', authenticateRequest);

  // Password reset request (only requires API key, no user auth)
  server.post('/reset-password', {
    preHandler: [validateApiKey],
    schema: {
      tags: ['auth'],
      summary: 'Request password reset email',
      description: 'Sends password reset email via Supabase. Requires vision-marine-api-key header.',
      headers: {
        type: 'object',
        required: ['vision-marine-api-key'],
        properties: {
          'vision-marine-api-key': { type: 'string' },
        },
      },
      body: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
          redirectTo: { type: 'string', format: 'uri' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
            statusCode: { type: 'number' },
          },
        },
      },
    },
  }, authController.requestPasswordReset);

  // Get user profile (requires both API key and user token)
  server.get('/profile', {
    preHandler: [server.authenticate],
    schema: {
      tags: ['auth'],
      summary: 'Get user business profile and permissions',
      description: 'Returns user profile with business context and redirect path. Requires both vision-marine-api-key and supabase-key-user headers.',
      headers: {
        type: 'object',
        required: ['vision-marine-api-key', 'supabase-key-user'],
        properties: {
          'vision-marine-api-key': { type: 'string' },
          'supabase-key-user': { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                nome: { type: 'string' },
                tipo_usuario: { type: 'string' },
                empresa: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    razao_social: { type: 'string' },
                  },
                },
                role: {
                  type: 'object',
                  properties: {
                    nome: { type: 'string' },
                    nivel_acesso: { type: 'number' },
                    permissoes: { type: 'object' },
                  },
                },
              },
            },
            redirectTo: { type: 'string' },
          },
        },
      },
    },
  }, authController.getProfile);

  // Create user by admin (B2B flow) - sends invitation email
  server.post('/users', {
    preHandler: [server.authenticate, requireRole('admin_empresa', 'super_admin')],
    schema: {
      tags: ['auth'],
      summary: 'Invite new user (Admin only)',
      description: 'Sends invitation email to create user account for B2B companies. User sets password via email link.',
      security: [{ Bearer: [] }],
      body: {
        type: 'object',
        required: ['email', 'nome', 'tipo_usuario'],
        properties: {
          email: { type: 'string', format: 'email' },
          nome: { type: 'string', minLength: 2 },
          tipo_usuario: {
            type: 'string',
            enum: ['aluno', 'colaborador', 'professor']
          },
          empresa_id: { type: 'string' },
          role_id: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  }, authController.createUser);

  // Resend invitation (Admin only)
  server.post('/resend-invitation', {
    preHandler: [server.authenticate, requireRole('admin_empresa', 'super_admin')],
    schema: {
      tags: ['auth'],
      summary: 'Resend user invitation (Admin only)',
      description: 'Resends invitation email to user. Requires admin permissions.',
      security: [{ Bearer: [] }],
      body: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  }, authController.resendInvitation);

  // Authentication health check
  server.get('/check', {
    preHandler: [server.authenticate],
    schema: {
      tags: ['auth'],
      summary: 'Check authentication status',
      description: 'Verifies JWT token and returns basic user info',
      security: [{ Bearer: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                nome: { type: 'string' },
                tipo_usuario: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, authController.authCheck);

  // Update user profile
  server.put('/profile', {
    preHandler: [server.authenticate],
    schema: {
      tags: ['auth'],
      summary: 'Update user profile',
      description: 'Updates user profile information',
      security: [{ Bearer: [] }],
      body: {
        type: 'object',
        properties: {
          nome: { type: 'string', minLength: 2 },
          telefone: { type: 'string' },
          avatar_url: { type: 'string', format: 'uri' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            userId: { type: 'string' },
          },
        },
      },
    },
  }, authController.updateProfile);
}