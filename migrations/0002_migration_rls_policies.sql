-- =====================================================================
-- VISION MARINE - MIGRATION 0002: RLS (Row Level Security) Policies
-- Created: 2025-09-19
-- Description: Implement comprehensive RLS policies for Vision Marine platform
-- Security Strategy: Multi-tenant B2B with granular role-based access
-- =====================================================================

-- =====================================================================
-- STEP 1: ENABLE RLS ON ALL TABLES
-- =====================================================================

-- Enable RLS on all main tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions_extended ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

-- =====================================================================
-- STEP 2: CREATE HELPER FUNCTIONS FOR RLS
-- =====================================================================

-- Function to get current user's ID from JWT
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT COALESCE(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

-- Function to get current user's role
CREATE OR REPLACE FUNCTION get_user_role() RETURNS varchar
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT r.nome
  FROM usuarios u
  JOIN roles r ON u.role_id = r.id
  WHERE u.id = auth.uid()
$$;

-- Function to get current user's company ID
CREATE OR REPLACE FUNCTION get_user_empresa_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT empresa_id
  FROM usuarios
  WHERE id = auth.uid()
$$;

-- Function to check if user is super admin
CREATE OR REPLACE FUNCTION is_super_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM usuarios u
    JOIN roles r ON u.role_id = r.id
    WHERE u.id = auth.uid()
    AND r.nome = 'super_admin'
  )
$$;

-- Function to check if user is admin of a company
CREATE OR REPLACE FUNCTION is_admin_empresa() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM usuarios u
    JOIN roles r ON u.role_id = r.id
    WHERE u.id = auth.uid()
    AND r.nome = 'admin_empresa'
  )
$$;

-- Function to check if user belongs to specific company
CREATE OR REPLACE FUNCTION belongs_to_empresa(empresa_uuid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM usuarios
    WHERE id = auth.uid()
    AND empresa_id = empresa_uuid
  )
$$;

-- =====================================================================
-- STEP 3: RLS POLICIES FOR ROLES TABLE
-- =====================================================================

-- Super admins can manage all roles
CREATE POLICY "super_admin_full_access_roles" ON roles
FOR ALL USING (is_super_admin());

-- All authenticated users can read roles (needed for permission checks)
CREATE POLICY "authenticated_read_roles" ON roles
FOR SELECT USING (auth.uid() IS NOT NULL);

-- =====================================================================
-- STEP 4: RLS POLICIES FOR EMPRESAS TABLE
-- =====================================================================

-- Super admins have full access to all companies
CREATE POLICY "super_admin_full_access_empresas" ON empresas
FOR ALL USING (is_super_admin());

-- Company admins can read/update their own company
CREATE POLICY "admin_empresa_own_company" ON empresas
FOR ALL USING (
  is_admin_empresa() AND id = get_user_empresa_id()
);

-- Users can read their own company basic info
CREATE POLICY "users_read_own_empresa" ON empresas
FOR SELECT USING (
  auth.uid() IS NOT NULL AND id = get_user_empresa_id()
);

-- =====================================================================
-- STEP 5: RLS POLICIES FOR USUARIOS TABLE
-- =====================================================================

-- Super admins have full access to all users
CREATE POLICY "super_admin_full_access_usuarios" ON usuarios
FOR ALL USING (is_super_admin());

-- Company admins can manage users from their company
CREATE POLICY "admin_empresa_manage_company_users" ON usuarios
FOR ALL USING (
  is_admin_empresa() AND empresa_id = get_user_empresa_id()
);

-- Users can read/update their own profile
CREATE POLICY "users_own_profile" ON usuarios
FOR ALL USING (id = auth.uid());

-- Colaboradores can read users from their company (read-only)
CREATE POLICY "colaborador_read_company_users" ON usuarios
FOR SELECT USING (
  get_user_role() = 'colaborador' AND empresa_id = get_user_empresa_id()
);

-- Professors can read students from their company
CREATE POLICY "professor_read_company_students" ON usuarios
FOR SELECT USING (
  get_user_role() = 'professor'
  AND empresa_id = get_user_empresa_id()
  AND tipo_usuario = 'aluno'
);

-- =====================================================================
-- STEP 6: RLS POLICIES FOR PERMISSIONS TABLE
-- =====================================================================

-- Super admins have full access to permissions
CREATE POLICY "super_admin_full_access_permissions" ON permissions
FOR ALL USING (is_super_admin());

-- All authenticated users can read permissions (needed for access control)
CREATE POLICY "authenticated_read_permissions" ON permissions
FOR SELECT USING (auth.uid() IS NOT NULL);

-- =====================================================================
-- STEP 7: RLS POLICIES FOR USER_SESSIONS_EXTENDED TABLE
-- =====================================================================

-- Super admins can see all sessions
CREATE POLICY "super_admin_all_sessions" ON user_sessions_extended
FOR ALL USING (is_super_admin());

-- Users can see only their own sessions
CREATE POLICY "users_own_sessions" ON user_sessions_extended
FOR ALL USING (usuario_id = auth.uid());

-- Company admins can see sessions from their company users
CREATE POLICY "admin_empresa_company_sessions" ON user_sessions_extended
FOR SELECT USING (
  is_admin_empresa() AND EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = usuario_id
    AND empresa_id = get_user_empresa_id()
  )
);

-- =====================================================================
-- STEP 8: RLS POLICIES FOR AUDIT_LOG TABLE
-- =====================================================================

-- Super admins can see all audit logs
CREATE POLICY "super_admin_all_audit_logs" ON audit_log
FOR ALL USING (is_super_admin());

-- Users can see their own actions in audit log
CREATE POLICY "users_own_audit_logs" ON audit_log
FOR SELECT USING (usuario_id = auth.uid());

-- Company admins can see audit logs from their company
CREATE POLICY "admin_empresa_company_audit_logs" ON audit_log
FOR SELECT USING (
  is_admin_empresa() AND EXISTS (
    SELECT 1 FROM usuarios
    WHERE id = usuario_id
    AND empresa_id = get_user_empresa_id()
  )
);

-- System can insert audit logs (for triggers)
CREATE POLICY "system_insert_audit_logs" ON audit_log
FOR INSERT WITH CHECK (true);

-- =====================================================================
-- STEP 9: RLS POLICIES FOR LOGIN_ATTEMPTS TABLE
-- =====================================================================

-- Super admins can see all login attempts
CREATE POLICY "super_admin_all_login_attempts" ON login_attempts
FOR ALL USING (is_super_admin());

-- Users can see their own login attempts
CREATE POLICY "users_own_login_attempts" ON login_attempts
FOR SELECT USING (
  email = (SELECT email FROM usuarios WHERE id = auth.uid())
);

-- Company admins can see login attempts from their company users
CREATE POLICY "admin_empresa_company_login_attempts" ON login_attempts
FOR SELECT USING (
  is_admin_empresa() AND EXISTS (
    SELECT 1 FROM usuarios
    WHERE email = login_attempts.email
    AND empresa_id = get_user_empresa_id()
  )
);

-- System can insert login attempts (for security tracking)
CREATE POLICY "system_insert_login_attempts" ON login_attempts
FOR INSERT WITH CHECK (true);

-- =====================================================================
-- STEP 10: CREATE BUSINESS RULE ENFORCEMENT FUNCTIONS
-- =====================================================================

-- Function to validate user permissions for specific actions
CREATE OR REPLACE FUNCTION check_user_permission(
  p_recurso varchar,
  p_acao varchar,
  p_target_empresa_id uuid DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  user_role varchar;
  user_empresa_id uuid;
  has_permission boolean := false;
BEGIN
  -- Get current user info
  SELECT r.nome, u.empresa_id
  INTO user_role, user_empresa_id
  FROM usuarios u
  JOIN roles r ON u.role_id = r.id
  WHERE u.id = auth.uid();

  -- Super admin has all permissions
  IF user_role = 'super_admin' THEN
    RETURN true;
  END IF;

  -- Check specific permissions based on role and resource
  SELECT EXISTS (
    SELECT 1
    FROM permissions p
    JOIN roles r ON p.role_id = r.id
    JOIN usuarios u ON u.role_id = r.id
    WHERE u.id = auth.uid()
    AND p.recurso = p_recurso
    AND p.acao = p_acao
    AND (
      p.escopo = 'global' OR
      (p.escopo = 'empresa' AND user_empresa_id = COALESCE(p_target_empresa_id, user_empresa_id)) OR
      (p.escopo = 'own' AND p_target_empresa_id IS NULL)
    )
  ) INTO has_permission;

  RETURN has_permission;
END;
$$;

-- Function to validate B2B business rules
CREATE OR REPLACE FUNCTION validate_b2b_rules(
  p_usuario_id uuid,
  p_empresa_id uuid,
  p_tipo_usuario varchar
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  -- Rule: Aluno B2B só pode estar vinculado a 1 empresa por vez
  IF p_tipo_usuario = 'aluno' AND p_empresa_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM usuarios
      WHERE id = p_usuario_id
      AND empresa_id IS NOT NULL
      AND empresa_id != p_empresa_id
      AND tipo_usuario = 'aluno'
    ) THEN
      RAISE EXCEPTION 'Aluno já está vinculado a outra empresa';
    END IF;
  END IF;

  -- Rule: Admin empresa deve pertencer à empresa que administra
  IF p_tipo_usuario = 'admin_empresa' AND p_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Admin empresa deve estar vinculado a uma empresa';
  END IF;

  -- Rule: Colaborador deve pertencer a uma empresa
  IF p_tipo_usuario = 'colaborador' AND p_empresa_id IS NULL THEN
    RAISE EXCEPTION 'Colaborador deve estar vinculado a uma empresa';
  END IF;

  RETURN true;
END;
$$;

-- =====================================================================
-- STEP 11: CREATE AUDIT TRIGGER FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert audit log entry
  INSERT INTO audit_log (
    usuario_id,
    action,
    resource_type,
    resource_id,
    old_values,
    new_values,
    timestamp,
    success
  ) VALUES (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id::text, OLD.id::text),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN to_jsonb(NEW) ELSE NULL END,
    NOW(),
    true
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit triggers to sensitive tables
DROP TRIGGER IF EXISTS audit_usuarios_trigger ON usuarios;
CREATE TRIGGER audit_usuarios_trigger
  AFTER INSERT OR UPDATE OR DELETE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

DROP TRIGGER IF EXISTS audit_empresas_trigger ON empresas;
CREATE TRIGGER audit_empresas_trigger
  AFTER INSERT OR UPDATE OR DELETE ON empresas
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- =====================================================================
-- STEP 12: CREATE VIEWS FOR COMMON QUERIES
-- =====================================================================

-- View for user details with role and company info
CREATE OR REPLACE VIEW view_usuarios_detalhados AS
SELECT
  u.id,
  u.email,
  u.nome,
  u.cpf_cnpj,
  u.tipo_usuario,
  u.status,
  u.telefone,
  u.data_nascimento,
  u.ultimo_login,
  u.created_at,
  u.updated_at,
  r.nome as role_nome,
  r.nivel_acesso,
  e.razao_social as empresa_nome,
  e.cnpj as empresa_cnpj,
  e.status as empresa_status
FROM usuarios u
LEFT JOIN roles r ON u.role_id = r.id
LEFT JOIN empresas e ON u.empresa_id = e.id;

-- RLS for the view (inherits from base tables)
ALTER VIEW view_usuarios_detalhados OWNER TO postgres;

-- =====================================================================
-- STEP 13: INSERT DEFAULT PERMISSIONS
-- =====================================================================

-- Insert permissions for each role
DO $$
DECLARE
  role_super_admin_id uuid;
  role_admin_empresa_id uuid;
  role_colaborador_id uuid;
  role_professor_id uuid;
  role_aluno_id uuid;
  role_visitante_id uuid;
BEGIN
  -- Get role IDs
  SELECT id INTO role_super_admin_id FROM roles WHERE nome = 'super_admin';
  SELECT id INTO role_admin_empresa_id FROM roles WHERE nome = 'admin_empresa';
  SELECT id INTO role_colaborador_id FROM roles WHERE nome = 'colaborador';
  SELECT id INTO role_professor_id FROM roles WHERE nome = 'professor';
  SELECT id INTO role_aluno_id FROM roles WHERE nome = 'aluno';
  SELECT id INTO role_visitante_id FROM roles WHERE nome = 'visitante';

  -- Super Admin permissions (global access)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_super_admin_id, 'usuarios', 'create', 'global'),
    (role_super_admin_id, 'usuarios', 'read', 'global'),
    (role_super_admin_id, 'usuarios', 'update', 'global'),
    (role_super_admin_id, 'usuarios', 'delete', 'global'),
    (role_super_admin_id, 'empresas', 'create', 'global'),
    (role_super_admin_id, 'empresas', 'read', 'global'),
    (role_super_admin_id, 'empresas', 'update', 'global'),
    (role_super_admin_id, 'empresas', 'delete', 'global'),
    (role_super_admin_id, 'cursos', 'create', 'global'),
    (role_super_admin_id, 'cursos', 'read', 'global'),
    (role_super_admin_id, 'cursos', 'update', 'global'),
    (role_super_admin_id, 'cursos', 'delete', 'global'),
    (role_super_admin_id, 'relatorios', 'read', 'global')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

  -- Admin Empresa permissions (company scope)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_admin_empresa_id, 'usuarios', 'create', 'empresa'),
    (role_admin_empresa_id, 'usuarios', 'read', 'empresa'),
    (role_admin_empresa_id, 'usuarios', 'update', 'empresa'),
    (role_admin_empresa_id, 'usuarios', 'delete', 'empresa'),
    (role_admin_empresa_id, 'turmas', 'create', 'empresa'),
    (role_admin_empresa_id, 'turmas', 'read', 'empresa'),
    (role_admin_empresa_id, 'turmas', 'update', 'empresa'),
    (role_admin_empresa_id, 'turmas', 'delete', 'empresa'),
    (role_admin_empresa_id, 'relatorios', 'read', 'empresa'),
    (role_admin_empresa_id, 'cursos', 'read', 'empresa')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

  -- Colaborador permissions (limited company scope)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_colaborador_id, 'usuarios', 'read', 'empresa'),
    (role_colaborador_id, 'turmas', 'read', 'empresa'),
    (role_colaborador_id, 'turmas', 'update', 'empresa'),
    (role_colaborador_id, 'materiais', 'read', 'empresa'),
    (role_colaborador_id, 'cursos', 'read', 'empresa')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

  -- Professor permissions (content creation)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_professor_id, 'usuarios', 'read', 'empresa'),
    (role_professor_id, 'conteudo', 'create', 'empresa'),
    (role_professor_id, 'conteudo', 'read', 'empresa'),
    (role_professor_id, 'conteudo', 'update', 'empresa'),
    (role_professor_id, 'turmas', 'read', 'empresa'),
    (role_professor_id, 'relatorios', 'read', 'empresa')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

  -- Aluno permissions (own data only)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_aluno_id, 'cursos', 'read', 'own'),
    (role_aluno_id, 'progresso', 'read', 'own'),
    (role_aluno_id, 'progresso', 'update', 'own'),
    (role_aluno_id, 'certificados', 'read', 'own')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

  -- Visitante permissions (public only)
  INSERT INTO permissions (role_id, recurso, acao, escopo) VALUES
    (role_visitante_id, 'cursos', 'read', 'own')
  ON CONFLICT (role_id, recurso, acao) DO NOTHING;

END $$;

-- =====================================================================
-- MIGRATION COMPLETE
-- =====================================================================

-- Log migration completion
INSERT INTO audit_log (action, resource_type, new_values, timestamp, success)
VALUES ('migration_executed', 'database_schema', '{"migration": "0002_migration_rls_policies", "version": "1.0"}', NOW(), true);