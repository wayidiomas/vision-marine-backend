export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          error_message: string | null
          id: string
          ip_address: unknown | null
          new_values: Json | null
          old_values: Json | null
          resource_id: string | null
          resource_type: string | null
          success: boolean | null
          timestamp: string | null
          user_agent: string | null
          usuario_id: string | null
        }
        Insert: {
          action: string
          error_message?: string | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          success?: boolean | null
          timestamp?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Update: {
          action?: string
          error_message?: string | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          success?: boolean | null
          timestamp?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "view_usuarios_detalhados"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          cnpj: string
          configuracoes: Json | null
          created_at: string | null
          data_contrato: string | null
          data_vencimento: string | null
          email_corporativo: string | null
          endereco: Json | null
          id: string
          nome_fantasia: string | null
          numero_funcionarios: number | null
          plano: string | null
          razao_social: string
          responsavel_id: string | null
          setor_atuacao: string | null
          status: string | null
          telefone: string | null
          updated_at: string | null
        }
        Insert: {
          cnpj: string
          configuracoes?: Json | null
          created_at?: string | null
          data_contrato?: string | null
          data_vencimento?: string | null
          email_corporativo?: string | null
          endereco?: Json | null
          id?: string
          nome_fantasia?: string | null
          numero_funcionarios?: number | null
          plano?: string | null
          razao_social: string
          responsavel_id?: string | null
          setor_atuacao?: string | null
          status?: string | null
          telefone?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string
          configuracoes?: Json | null
          created_at?: string | null
          data_contrato?: string | null
          data_vencimento?: string | null
          email_corporativo?: string | null
          endereco?: Json | null
          id?: string
          nome_fantasia?: string | null
          numero_funcionarios?: number | null
          plano?: string | null
          razao_social?: string
          responsavel_id?: string | null
          setor_atuacao?: string | null
          status?: string | null
          telefone?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_empresas_responsavel"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_empresas_responsavel"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "view_usuarios_detalhados"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          email: string
          failure_reason: string | null
          id: string
          ip_address: unknown
          success: boolean
          timestamp: string | null
          user_agent: string | null
        }
        Insert: {
          email: string
          failure_reason?: string | null
          id?: string
          ip_address: unknown
          success: boolean
          timestamp?: string | null
          user_agent?: string | null
        }
        Update: {
          email?: string
          failure_reason?: string | null
          id?: string
          ip_address?: unknown
          success?: boolean
          timestamp?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      permissions: {
        Row: {
          acao: string
          condicoes: Json | null
          created_at: string | null
          escopo: string | null
          id: string
          recurso: string
          role_id: string | null
        }
        Insert: {
          acao: string
          condicoes?: Json | null
          created_at?: string | null
          escopo?: string | null
          id?: string
          recurso: string
          role_id?: string | null
        }
        Update: {
          acao?: string
          condicoes?: Json | null
          created_at?: string | null
          escopo?: string | null
          id?: string
          recurso?: string
          role_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string | null
          id: string
          nivel_acesso: number
          nome: string
          permissoes: Json | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          nivel_acesso: number
          nome: string
          permissoes?: Json | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          id?: string
          nivel_acesso?: number
          nome?: string
          permissoes?: Json | null
        }
        Relationships: []
      }
      user_sessions_extended: {
        Row: {
          created_at: string | null
          device_info: Json | null
          expires_at: string | null
          id: string
          ip_address: unknown | null
          is_active: boolean | null
          last_activity_at: string | null
          login_method: string | null
          supabase_session_id: string | null
          usuario_id: string
        }
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown | null
          is_active?: boolean | null
          last_activity_at?: string | null
          login_method?: string | null
          supabase_session_id?: string | null
          usuario_id: string
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown | null
          is_active?: boolean | null
          last_activity_at?: string | null
          login_method?: string | null
          supabase_session_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_extended_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_sessions_extended_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "view_usuarios_detalhados"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          avatar_url: string | null
          configuracoes: Json | null
          cpf_cnpj: string | null
          created_at: string | null
          data_nascimento: string | null
          email: string
          empresa_id: string | null
          endereco: Json | null
          id: string
          nome: string
          role_id: string
          status: string | null
          telefone: string | null
          tipo_usuario: string
          ultimo_login: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          configuracoes?: Json | null
          cpf_cnpj?: string | null
          created_at?: string | null
          data_nascimento?: string | null
          email: string
          empresa_id?: string | null
          endereco?: Json | null
          id: string
          nome: string
          role_id: string
          status?: string | null
          telefone?: string | null
          tipo_usuario: string
          ultimo_login?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          configuracoes?: Json | null
          cpf_cnpj?: string | null
          created_at?: string | null
          data_nascimento?: string | null
          email?: string
          empresa_id?: string | null
          endereco?: Json | null
          id?: string
          nome?: string
          role_id?: string
          status?: string | null
          telefone?: string | null
          tipo_usuario?: string
          ultimo_login?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      view_auth_audit: {
        Row: {
          action: string | null
          email: string | null
          id: string | null
          ip_address: unknown | null
          nome: string | null
          resource_type: string | null
          success: boolean | null
          timestamp: string | null
          tipo_usuario: string | null
          user_agent: string | null
          usuario_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "view_usuarios_detalhados"
            referencedColumns: ["id"]
          },
        ]
      }
      view_user_sessions: {
        Row: {
          created_at: string | null
          device_info: Json | null
          email: string | null
          empresa_nome: string | null
          id: string | null
          ip_address: unknown | null
          is_active: boolean | null
          last_activity_at: string | null
          login_method: string | null
          nome: string | null
          tipo_usuario: string | null
          usuario_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_extended_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_sessions_extended_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "view_usuarios_detalhados"
            referencedColumns: ["id"]
          },
        ]
      }
      view_usuarios_detalhados: {
        Row: {
          cpf_cnpj: string | null
          created_at: string | null
          data_nascimento: string | null
          email: string | null
          empresa_cnpj: string | null
          empresa_nome: string | null
          empresa_status: string | null
          id: string | null
          nivel_acesso: number | null
          nome: string | null
          role_nome: string | null
          status: string | null
          telefone: string | null
          tipo_usuario: string | null
          ultimo_login: string | null
          updated_at: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      check_user_permission: {
        Args: {
          p_acao: string
          p_recurso: string
          p_target_empresa_id?: string
        }
        Returns: boolean
      }
      create_empresa_with_admin: {
        Args: {
          p_admin_email: string
          p_admin_nome: string
          p_admin_telefone?: string
          p_cnpj: string
          p_nome_fantasia: string
          p_plano?: string
          p_razao_social: string
          p_setor_atuacao?: string
        }
        Returns: Json
      }
      get_user_empresa_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_profile: {
        Args: { p_user_id?: string }
        Returns: Json
      }
      get_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_admin_empresa: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      link_user_to_empresa: {
        Args: {
          p_empresa_id: string
          p_new_tipo_usuario?: string
          p_user_id: string
        }
        Returns: Json
      }
      update_user_profile: {
        Args: {
          p_avatar_url?: string
          p_data_nascimento?: string
          p_endereco?: Json
          p_nome?: string
          p_telefone?: string
        }
        Returns: Json
      }
      validate_b2b_rules: {
        Args: {
          p_empresa_id: string
          p_tipo_usuario: string
          p_usuario_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// Additional type helpers for the Vision Marine project
export type Usuario = Tables<'usuarios'>
export type UsuarioInsert = TablesInsert<'usuarios'>
export type UsuarioUpdate = TablesUpdate<'usuarios'>

export type Empresa = Tables<'empresas'>
export type EmpresaInsert = TablesInsert<'empresas'>
export type EmpresaUpdate = TablesUpdate<'empresas'>

export type Role = Tables<'roles'>
export type Permission = Tables<'permissions'>
export type AuditLog = Tables<'audit_log'>
export type LoginAttempt = Tables<'login_attempts'>
export type UserSessionExtended = Tables<'user_sessions_extended'>

export type UsuarioDetalhado = Tables<'view_usuarios_detalhados'>
export type AuthAudit = Tables<'view_auth_audit'>
export type UserSession = Tables<'view_user_sessions'>

// Enums from database
export type TipoUsuario = 'aluno' | 'empresa' | 'colaborador' | 'admin_empresa' | 'professor' | 'super_admin'
export type StatusUsuario = 'ativo' | 'inativo' | 'suspenso' | 'pendente'
export type StatusEmpresa = 'ativo' | 'inativo' | 'suspenso' | 'trial'
export type PlanoEmpresa = 'basico' | 'premium' | 'enterprise'
export type LoginMethod = 'email' | 'google' | 'microsoft'
export type Escopo = 'own' | 'empresa' | 'global'

// Database function types
export type CreateEmpresaWithAdminArgs = Database['public']['Functions']['create_empresa_with_admin']['Args']
export type LinkUserToEmpresaArgs = Database['public']['Functions']['link_user_to_empresa']['Args']
export type UpdateUserProfileArgs = Database['public']['Functions']['update_user_profile']['Args']
export type CheckUserPermissionArgs = Database['public']['Functions']['check_user_permission']['Args']