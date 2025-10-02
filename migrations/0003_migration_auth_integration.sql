-- =====================================================================
-- VISION MARINE - MIGRATION 0003: Supabase Auth Integration
-- Created: 2025-09-19
-- Description: Integrate auth.users with public.usuarios via triggers
-- Strategy: Auto-sync user data between Supabase Auth and Vision Marine
-- =====================================================================

-- =====================================================================
-- STEP 1: CREATE AUTH INTEGRATION FUNCTIONS
-- =====================================================================

-- Function to handle new user registration
-- This function runs when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  default_role_id uuid;
  user_empresa_id uuid := NULL;
  user_tipo varchar := 'aluno'; -- Default type
  user_nome varchar;
  user_telefone varchar;
  user_cpf_cnpj varchar;
BEGIN
  -- Extract user metadata from auth.users
  user_nome := COALESCE(
    NEW.raw_user_meta_data ->> 'nome',
    NEW.raw_user_meta_data ->> 'name',
    NEW.raw_user_meta_data ->> 'full_name',
    SPLIT_PART(NEW.email, '@', 1) -- fallback to email prefix
  );

  user_telefone := NEW.raw_user_meta_data ->> 'telefone';
  user_cpf_cnpj := NEW.raw_user_meta_data ->> 'cpf_cnpj';

  -- Determine user type from metadata (default: aluno)
  user_tipo := COALESCE(
    NEW.raw_user_meta_data ->> 'tipo_usuario',
    'aluno'
  );

  -- Get empresa_id from metadata if provided
  IF NEW.raw_user_meta_data ? 'empresa_id' THEN
    user_empresa_id := (NEW.raw_user_meta_data ->> 'empresa_id')::uuid;
  END IF;

  -- Get default role ID for the user type
  SELECT id INTO default_role_id
  FROM roles
  WHERE nome = user_tipo
  LIMIT 1;

  -- Fallback to 'aluno' role if type not found
  IF default_role_id IS NULL THEN
    SELECT id INTO default_role_id
    FROM roles
    WHERE nome = 'aluno'
    LIMIT 1;
  END IF;

  -- Insert into public.usuarios
  INSERT INTO public.usuarios (
    id,
    email,
    nome,
    cpf_cnpj,
    tipo_usuario,
    empresa_id,
    role_id,
    status,
    telefone,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    NEW.email,
    user_nome,
    user_cpf_cnpj,
    user_tipo,
    user_empresa_id,
    default_role_id,
    'ativo',
    user_telefone,
    NOW(),
    NOW()
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't block user creation
    INSERT INTO audit_log (
      action,
      resource_type,
      error_message,
      timestamp,
      success,
      new_values
    ) VALUES (
      'handle_new_user_error',
      'auth_integration',
      SQLERRM,
      NOW(),
      false,
      jsonb_build_object(
        'user_id', NEW.id,
        'email', NEW.email,
        'error', SQLERRM
      )
    );
    RETURN NEW;
END;
$$;

-- Function to handle user updates
-- Syncs changes from auth.users to public.usuarios
CREATE OR REPLACE FUNCTION public.handle_user_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  user_nome varchar;
  user_telefone varchar;
BEGIN
  -- Only update if email or metadata changed
  IF OLD.email IS DISTINCT FROM NEW.email OR
     OLD.raw_user_meta_data IS DISTINCT FROM NEW.raw_user_meta_data THEN

    -- Extract updated metadata
    user_nome := COALESCE(
      NEW.raw_user_meta_data ->> 'nome',
      NEW.raw_user_meta_data ->> 'name',
      NEW.raw_user_meta_data ->> 'full_name'
    );

    user_telefone := NEW.raw_user_meta_data ->> 'telefone';

    -- Update public.usuarios
    UPDATE public.usuarios
    SET
      email = NEW.email,
      nome = COALESCE(user_nome, nome), -- Keep existing if no new name
      telefone = COALESCE(user_telefone, telefone),
      updated_at = NOW()
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't block update
    INSERT INTO audit_log (
      action,
      resource_type,
      error_message,
      timestamp,
      success,
      old_values,
      new_values
    ) VALUES (
      'handle_user_update_error',
      'auth_integration',
      SQLERRM,
      NOW(),
      false,
      jsonb_build_object('user_id', OLD.id),
      jsonb_build_object('user_id', NEW.id, 'error', SQLERRM)
    );
    RETURN NEW;
END;
$$;

-- Function to handle user deletion
-- Cascades deletion from auth.users to public.usuarios
CREATE OR REPLACE FUNCTION public.handle_user_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  -- Delete from public.usuarios (should cascade due to FK)
  -- But we'll be explicit for logging
  DELETE FROM public.usuarios WHERE id = OLD.id;

  -- Log the deletion
  INSERT INTO audit_log (
    action,
    resource_type,
    resource_id,
    timestamp,
    success,
    old_values
  ) VALUES (
    'user_deleted',
    'auth_integration',
    OLD.id::text,
    NOW(),
    true,
    jsonb_build_object(
      'user_id', OLD.id,
      'email', OLD.email
    )
  );

  RETURN OLD;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error
    INSERT INTO audit_log (
      action,
      resource_type,
      error_message,
      timestamp,
      success,
      old_values
    ) VALUES (
      'handle_user_delete_error',
      'auth_integration',
      SQLERRM,
      NOW(),
      false,
      jsonb_build_object('user_id', OLD.id, 'error', SQLERRM)
    );
    RETURN OLD;
END;
$$;

-- =====================================================================
-- STEP 2: CREATE AUTH TRIGGERS
-- =====================================================================

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger for user updates
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_update();

-- Trigger for user deletion
CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_delete();

-- =====================================================================
-- STEP 3: CREATE BUSINESS LOGIC FUNCTIONS
-- =====================================================================

-- Function to create a B2B company user (admin + company)
CREATE OR REPLACE FUNCTION public.create_empresa_with_admin(
  p_razao_social varchar(255),
  p_nome_fantasia varchar(255),
  p_cnpj varchar(18),
  p_admin_email varchar(255),
  p_admin_nome varchar(255),
  p_admin_telefone varchar(20) DEFAULT NULL,
  p_setor_atuacao varchar(100) DEFAULT NULL,
  p_plano varchar(50) DEFAULT 'basico'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_empresa_id uuid;
  admin_role_id uuid;
  result jsonb;
BEGIN
  -- Validate CNPJ format (basic check)
  IF LENGTH(p_cnpj) != 18 THEN
    RAISE EXCEPTION 'CNPJ deve ter 18 caracteres (com pontuação)';
  END IF;

  -- Get admin_empresa role
  SELECT id INTO admin_role_id FROM roles WHERE nome = 'admin_empresa';
  IF admin_role_id IS NULL THEN
    RAISE EXCEPTION 'Role admin_empresa não encontrada';
  END IF;

  -- Create empresa
  INSERT INTO empresas (
    razao_social,
    nome_fantasia,
    cnpj,
    setor_atuacao,
    plano,
    status
  ) VALUES (
    p_razao_social,
    p_nome_fantasia,
    p_cnpj,
    p_setor_atuacao,
    p_plano,
    'trial' -- Start as trial
  ) RETURNING id INTO new_empresa_id;

  -- Build result
  result := jsonb_build_object(
    'success', true,
    'empresa_id', new_empresa_id,
    'message', 'Empresa criada com sucesso. O admin deve ser criado via Supabase Auth.',
    'next_steps', jsonb_build_array(
      'Criar usuário via supabase.auth.signUp() com metadata:',
      jsonb_build_object(
        'tipo_usuario', 'admin_empresa',
        'empresa_id', new_empresa_id,
        'nome', p_admin_nome,
        'telefone', p_admin_telefone
      )
    )
  );

  RETURN result;

EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'CNPJ já cadastrado'
    );
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Function to link existing user to company
CREATE OR REPLACE FUNCTION public.link_user_to_empresa(
  p_user_id uuid,
  p_empresa_id uuid,
  p_new_tipo_usuario varchar(20) DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_type varchar;
  new_role_id uuid;
  result jsonb;
BEGIN
  -- Get current user type
  SELECT tipo_usuario INTO current_user_type
  FROM usuarios WHERE id = p_user_id;

  IF current_user_type IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Usuário não encontrado'
    );
  END IF;

  -- Determine new user type
  IF p_new_tipo_usuario IS NOT NULL THEN
    current_user_type := p_new_tipo_usuario;
  END IF;

  -- Get role ID for user type
  SELECT id INTO new_role_id FROM roles WHERE nome = current_user_type;

  -- Update user
  UPDATE usuarios SET
    empresa_id = p_empresa_id,
    tipo_usuario = current_user_type,
    role_id = new_role_id,
    updated_at = NOW()
  WHERE id = p_user_id;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'success', true,
      'message', 'Usuário vinculado à empresa com sucesso'
    );
  ELSE
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Falha ao atualizar usuário'
    );
  END IF;

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================================
-- STEP 4: CREATE UTILITY FUNCTIONS FOR AUTH
-- =====================================================================

-- Function to get complete user profile
CREATE OR REPLACE FUNCTION public.get_user_profile(p_user_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'nome', u.nome,
    'tipo_usuario', u.tipo_usuario,
    'status', u.status,
    'telefone', u.telefone,
    'cpf_cnpj', u.cpf_cnpj,
    'avatar_url', u.avatar_url,
    'ultimo_login', u.ultimo_login,
    'empresa', CASE
      WHEN e.id IS NOT NULL THEN jsonb_build_object(
        'id', e.id,
        'razao_social', e.razao_social,
        'nome_fantasia', e.nome_fantasia,
        'cnpj', e.cnpj,
        'status', e.status,
        'plano', e.plano
      )
      ELSE NULL
    END,
    'role', jsonb_build_object(
      'id', r.id,
      'nome', r.nome,
      'descricao', r.descricao,
      'nivel_acesso', r.nivel_acesso
    ),
    'permissions', (
      SELECT jsonb_agg(
        jsonb_build_object(
          'recurso', p.recurso,
          'acao', p.acao,
          'escopo', p.escopo
        )
      )
      FROM permissions p
      WHERE p.role_id = r.id
    )
  )
  FROM usuarios u
  LEFT JOIN empresas e ON u.empresa_id = e.id
  LEFT JOIN roles r ON u.role_id = r.id
  WHERE u.id = COALESCE(p_user_id, auth.uid());
$$;

-- Function to update user profile (safe fields only)
CREATE OR REPLACE FUNCTION public.update_user_profile(
  p_nome varchar(255) DEFAULT NULL,
  p_telefone varchar(20) DEFAULT NULL,
  p_avatar_url text DEFAULT NULL,
  p_data_nascimento date DEFAULT NULL,
  p_endereco jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_id uuid;
  result jsonb;
BEGIN
  user_id := auth.uid();

  IF user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Usuário não autenticado'
    );
  END IF;

  UPDATE usuarios SET
    nome = COALESCE(p_nome, nome),
    telefone = COALESCE(p_telefone, telefone),
    avatar_url = COALESCE(p_avatar_url, avatar_url),
    data_nascimento = COALESCE(p_data_nascimento, data_nascimento),
    endereco = COALESCE(p_endereco, endereco),
    updated_at = NOW()
  WHERE id = user_id;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'success', true,
      'message', 'Perfil atualizado com sucesso'
    );
  ELSE
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Usuário não encontrado'
    );
  END IF;

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================================
-- STEP 5: CREATE RLS POLICIES FOR AUTH FUNCTIONS
-- =====================================================================

-- Grant permissions to auth functions
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.handle_user_update() TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.handle_user_delete() TO supabase_auth_admin;

-- Grant permissions to business functions
GRANT EXECUTE ON FUNCTION public.create_empresa_with_admin(varchar, varchar, varchar, varchar, varchar, varchar, varchar, varchar) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_user_to_empresa(uuid, uuid, varchar) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_profile(varchar, varchar, text, date, jsonb) TO authenticated;

-- Revoke from public
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.handle_user_update() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.handle_user_delete() FROM anon, public;

-- =====================================================================
-- STEP 6: CREATE VIEWS FOR COMMON AUTH QUERIES
-- =====================================================================

-- View for user sessions with extended info
CREATE OR REPLACE VIEW view_user_sessions AS
SELECT
  s.id,
  s.usuario_id,
  u.email,
  u.nome,
  u.tipo_usuario,
  e.razao_social as empresa_nome,
  s.device_info,
  s.ip_address,
  s.login_method,
  s.last_activity_at,
  s.is_active,
  s.created_at
FROM user_sessions_extended s
LEFT JOIN usuarios u ON s.usuario_id = u.id
LEFT JOIN empresas e ON u.empresa_id = e.id;

-- View for auth audit trail
CREATE OR REPLACE VIEW view_auth_audit AS
SELECT
  a.id,
  a.usuario_id,
  u.email,
  u.nome,
  u.tipo_usuario,
  a.action,
  a.resource_type,
  a.timestamp,
  a.success,
  a.ip_address,
  a.user_agent
FROM audit_log a
LEFT JOIN usuarios u ON a.usuario_id = u.id
WHERE a.resource_type IN ('auth_integration', 'usuarios', 'empresas')
ORDER BY a.timestamp DESC;

-- =====================================================================
-- STEP 7: INSERT TEST DATA AND DOCUMENTATION
-- =====================================================================

-- Insert helpful documentation in audit log
INSERT INTO audit_log (action, resource_type, new_values, timestamp, success)
VALUES (
  'auth_integration_setup',
  'documentation',
  jsonb_build_object(
    'migration', '0003_migration_auth_integration',
    'version', '1.0',
    'features', jsonb_build_array(
      'Supabase Auth integration via triggers',
      'Auto-creation of usuarios from auth.users',
      'Metadata extraction and mapping',
      'Business functions for B2B setup',
      'User profile management',
      'Complete audit trail'
    ),
    'usage', jsonb_build_object(
      'signup', 'Use supabase.auth.signUp() with metadata for user type and company',
      'profile', 'Call get_user_profile() for complete user info',
      'company_setup', 'Use create_empresa_with_admin() for new B2B accounts'
    )
  ),
  NOW(),
  true
);

-- =====================================================================
-- MIGRATION COMPLETE
-- =====================================================================

-- Log migration completion
INSERT INTO audit_log (action, resource_type, new_values, timestamp, success)
VALUES ('migration_executed', 'database_schema', '{"migration": "0003_migration_auth_integration", "version": "1.0"}', NOW(), true);