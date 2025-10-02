import { supabaseAdmin } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import { RegisterInput } from '@/models/authSchemas';

interface SupabaseUserResult {
  user: {
    id: string;
    email: string;
    nome: string;
    tipo_usuario: string;
    empresa?: {
      id: string;
      razao_social: string;
    };
    role?: {
      nome: string;
      nivel_acesso: number;
      permissoes: any;
    };
  };
  redirectTo: string;
}

interface SessionInfo {
  usuario_id: string;
  device_info: any;
  ip_address: string;
  login_method: string;
}

export const authService = {
  // Send password reset email (Frontend will call this)
  requestPasswordReset: async (email: string, redirectTo?: string): Promise<{ message: string }> => {
    try {
      const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo || `${process.env.FRONTEND_URL}/auth/reset-password`,
      });

      if (error) {
        throw new AppError('Failed to send password reset email', 500, 'PASSWORD_RESET_ERROR');
      }

      return {
        message: 'Password reset email sent successfully. Please check your email.',
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Password reset request failed', 500, 'PASSWORD_RESET_ERROR');
    }
  },

  // Get user profile with business context (called after frontend authenticates with Supabase)
  getUserProfile: async (userId: string): Promise<SupabaseUserResult> => {
    try {
      // Fetch user business profile with related data
      const { data: profile, error } = await supabaseAdmin
        .from('usuarios')
        .select(`
          *,
          empresas (*),
          roles (*)
        `)
        .eq('id', userId)
        .single();

      if (error || !profile) {
        throw new AppError('User profile not found', 404, 'USER_NOT_FOUND');
      }

      if (profile.status !== 'ativo') {
        throw new AppError('Account is not active', 403, 'ACCOUNT_INACTIVE');
      }

      // Determine redirect path based on user type
      const redirectTo = getRedirectPath(profile);

      return {
        user: {
          id: profile.id,
          email: profile.email,
          nome: profile.nome,
          tipo_usuario: profile.tipo_usuario,
          empresa: profile.empresas ? {
            id: profile.empresas.id,
            razao_social: profile.empresas.razao_social,
          } : undefined,
          role: {
            nome: profile.roles.nome,
            nivel_acesso: profile.roles.nivel_acesso,
            permissoes: profile.roles.permissoes,
          },
        },
        redirectTo,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get user profile', 500, 'GET_PROFILE_ERROR');
    }
  },

  // Validate Supabase JWT token and return user info
  validateToken: async (token: string) => {
    try {
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

      if (error || !user) {
        throw new AppError('Invalid token', 401, 'INVALID_TOKEN');
      }

      return user;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Token validation failed', 401, 'TOKEN_VALIDATION_ERROR');
    }
  },

  // Create extended session tracking
  createSession: async (sessionInfo: SessionInfo): Promise<void> => {
    try {
      await supabaseAdmin
        .from('user_sessions_extended')
        .insert({
          usuario_id: sessionInfo.usuario_id,
          device_info: sessionInfo.device_info,
          ip_address: sessionInfo.ip_address,
          login_method: sessionInfo.login_method,
          is_active: true,
        });
    } catch (error) {
      // Session tracking failure shouldn't block login
      console.error('Failed to create session tracking:', error);
    }
  },

  // Update user last login
  updateLastLogin: async (userId: string): Promise<void> => {
    try {
      await supabaseAdmin
        .from('usuarios')
        .update({ ultimo_login: new Date().toISOString() })
        .eq('id', userId);
    } catch (error) {
      // Last login update failure shouldn't block login
      console.error('Failed to update last login:', error);
    }
  },

  // Create user by admin (B2B flow) - generates invite email
  createUserByAdmin: async (userData: any, adminId: string): Promise<{ message: string }> => {
    try {
      // Verify admin has permission
      const { data: admin } = await supabaseAdmin
        .from('usuarios')
        .select('tipo_usuario, empresa_id')
        .eq('id', adminId)
        .single();

      if (!admin || !['admin_empresa', 'super_admin'].includes(admin.tipo_usuario)) {
        throw new AppError('Insufficient permissions', 403, 'INSUFFICIENT_PERMISSIONS');
      }

      // Create user in Supabase Auth with invite (no password yet)
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        userData.email.toLowerCase(),
        {
          redirectTo: `${process.env.FRONTEND_URL}/auth/invite-callback`,
          data: {
            nome: userData.nome,
            tipo_usuario: userData.tipo_usuario,
            empresa_id: userData.empresa_id || admin.empresa_id,
            role_id: userData.role_id,
            invited_by: adminId,
          },
        }
      );

      if (authError || !authData.user) {
        throw new AppError('Failed to send user invitation', 500, 'USER_INVITATION_ERROR');
      }

      return {
        message: 'User invitation sent successfully. User will receive an email to set their password.',
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('User invitation failed', 500, 'USER_INVITATION_ERROR');
    }
  },

  // Resend invitation to user (B2B flow)
  resendInvitation: async (email: string, adminId: string): Promise<{ message: string }> => {
    try {
      // Verify admin has permission
      const { data: admin } = await supabaseAdmin
        .from('usuarios')
        .select('tipo_usuario, empresa_id')
        .eq('id', adminId)
        .single();

      if (!admin || !['admin_empresa', 'super_admin'].includes(admin.tipo_usuario)) {
        throw new AppError('Insufficient permissions', 403, 'INSUFFICIENT_PERMISSIONS');
      }

      // Resend invitation
      const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${process.env.FRONTEND_URL}/auth/invite-callback`,
      });

      if (error) {
        throw new AppError('Failed to resend invitation', 500, 'RESEND_INVITATION_ERROR');
      }

      return {
        message: 'Invitation resent successfully.',
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Resend invitation failed', 500, 'RESEND_INVITATION_ERROR');
    }
  },
};

// Helper function to determine redirect path based on user type
function getRedirectPath(profile: any): string {
  switch (profile.tipo_usuario) {
    case 'super_admin':
      return '/admin/dashboard';
    case 'admin_empresa':
      return '/empresa/dashboard';
    case 'colaborador':
      return '/empresa/turmas';
    case 'professor':
      return '/instructor/turmas';
    case 'aluno':
      return profile.empresa_id ? '/b2b/cursos' : '/cursos';
    default:
      return '/dashboard';
  }
}