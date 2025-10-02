import { FastifyReply, FastifyRequest } from 'fastify';
import { authService } from '@/services/authService';
import { RegisterInput } from '@/models/authSchemas';
import { AppError } from '@/middleware/errorHandler';

export const authController = {
  // Request password reset (called from frontend)
  requestPasswordReset: async (
    request: FastifyRequest<{ Body: { email: string; redirectTo?: string } }>,
    reply: FastifyReply
  ): Promise<void> => {
    try {
      const { email, redirectTo } = request.body;
      const result = await authService.requestPasswordReset(email, redirectTo);

      reply.send(result);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Password reset request failed', 500, 'PASSWORD_RESET_ERROR');
    }
  },

  // Get user profile (called after frontend authenticates with Supabase)
  getProfile: async (
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> => {
    try {
      // User data is already attached by auth middleware
      if (!request.user) {
        throw new AppError('User not authenticated', 401, 'UNAUTHORIZED');
      }

      // Get full profile with redirect info
      const profile = await authService.getUserProfile(request.user.id);

      reply.send(profile);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get profile', 500, 'GET_PROFILE_ERROR');
    }
  },

  // Create new user (Admin only - B2B flow) - sends invitation
  createUser: async (
    request: FastifyRequest<{ Body: any }>,
    reply: FastifyReply
  ): Promise<void> => {
    try {
      if (!request.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      const result = await authService.createUserByAdmin(request.body, request.user.id);

      reply.status(201).send(result);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('User invitation failed', 500, 'USER_INVITATION_ERROR');
    }
  },

  // Resend invitation (Admin only)
  resendInvitation: async (
    request: FastifyRequest<{ Body: { email: string } }>,
    reply: FastifyReply
  ): Promise<void> => {
    try {
      if (!request.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      const { email } = request.body;
      const result = await authService.resendInvitation(email, request.user.id);

      reply.send(result);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Resend invitation failed', 500, 'RESEND_INVITATION_ERROR');
    }
  },

  // Health check endpoint that requires authentication
  authCheck: async (
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> => {
    reply.send({
      message: 'Authentication successful',
      user: {
        id: request.user?.id,
        email: request.user?.email,
        nome: request.user?.nome,
        tipo_usuario: request.user?.tipo_usuario,
      },
    });
  },

  // Update user profile
  updateProfile: async (
    request: FastifyRequest<{ Body: any }>,
    reply: FastifyReply
  ): Promise<void> => {
    try {
      if (!request.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      // Update user profile in usuarios table using service role
      // This would be implemented in a separate service method
      reply.send({
        message: 'Profile update endpoint - to be implemented',
        userId: request.user.id,
      });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Profile update failed', 500, 'PROFILE_UPDATE_ERROR');
    }
  },
};