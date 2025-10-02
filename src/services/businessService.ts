import { callFunction } from '@/config/database';
import { AppError } from '@/middleware/errorHandler';
import {
  CreateEmpresaWithAdminArgs,
  LinkUserToEmpresaArgs,
  UpdateUserProfileArgs,
} from '@/types/supabase';

export const businessService = {
  /**
   * Create a new company with its admin user
   */
  createEmpresaWithAdmin: async (data: CreateEmpresaWithAdminArgs) => {
    try {
      const result = await callFunction('create_empresa_with_admin', data);
      return result;
    } catch (error) {
      console.error('Error creating empresa with admin:', error);
      throw new AppError(
        'Failed to create company with admin',
        500,
        'CREATE_EMPRESA_ADMIN_ERROR'
      );
    }
  },

  /**
   * Link a user to a company
   */
  linkUserToEmpresa: async (data: LinkUserToEmpresaArgs) => {
    try {
      const result = await callFunction('link_user_to_empresa', data);
      return result;
    } catch (error) {
      console.error('Error linking user to empresa:', error);
      throw new AppError(
        'Failed to link user to company',
        500,
        'LINK_USER_EMPRESA_ERROR'
      );
    }
  },

  /**
   * Update user profile using the database function
   */
  updateUserProfile: async (data: UpdateUserProfileArgs) => {
    try {
      const result = await callFunction('update_user_profile', data);
      return result;
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw new AppError(
        'Failed to update user profile',
        500,
        'UPDATE_PROFILE_ERROR'
      );
    }
  },

  /**
   * Get user profile using the database function
   */
  getUserProfile: async (userId?: string) => {
    try {
      const result = await callFunction('get_user_profile', { p_user_id: userId });
      return result;
    } catch (error) {
      console.error('Error getting user profile:', error);
      throw new AppError(
        'Failed to get user profile',
        500,
        'GET_PROFILE_ERROR'
      );
    }
  },

  /**
   * Get current user's empresa ID
   */
  getUserEmpresaId: async () => {
    try {
      const result = await callFunction<string>('get_user_empresa_id');
      return result;
    } catch (error) {
      console.error('Error getting user empresa ID:', error);
      throw new AppError(
        'Failed to get user company ID',
        500,
        'GET_EMPRESA_ID_ERROR'
      );
    }
  },

  /**
   * Get current user's role
   */
  getUserRole: async () => {
    try {
      const result = await callFunction<string>('get_user_role');
      return result;
    } catch (error) {
      console.error('Error getting user role:', error);
      throw new AppError(
        'Failed to get user role',
        500,
        'GET_USER_ROLE_ERROR'
      );
    }
  },

  /**
   * Check if current user is super admin
   */
  isSuperAdmin: async () => {
    try {
      const result = await callFunction<boolean>('is_super_admin');
      return result;
    } catch (error) {
      console.error('Error checking super admin status:', error);
      return false; // Default to false on error
    }
  },

  /**
   * Check if current user is admin of their company
   */
  isAdminEmpresa: async () => {
    try {
      const result = await callFunction<boolean>('is_admin_empresa');
      return result;
    } catch (error) {
      console.error('Error checking admin empresa status:', error);
      return false; // Default to false on error
    }
  },

  /**
   * Check user permission for a specific action on a resource
   */
  checkUserPermission: async (recurso: string, acao: string, targetEmpresaId?: string) => {
    try {
      const result = await callFunction<boolean>('check_user_permission', {
        p_recurso: recurso,
        p_acao: acao,
        p_target_empresa_id: targetEmpresaId,
      });
      return result;
    } catch (error) {
      console.error('Error checking user permission:', error);
      return false; // Default to false on error
    }
  },

  /**
   * Validate B2B business rules
   */
  validateB2BRules: async (usuarioId: string, empresaId: string, tipoUsuario: string) => {
    try {
      const result = await callFunction<boolean>('validate_b2b_rules', {
        p_usuario_id: usuarioId,
        p_empresa_id: empresaId,
        p_tipo_usuario: tipoUsuario,
      });
      return result;
    } catch (error) {
      console.error('Error validating B2B rules:', error);
      throw new AppError(
        'Failed to validate business rules',
        500,
        'B2B_VALIDATION_ERROR'
      );
    }
  },
};