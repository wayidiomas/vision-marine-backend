-- =====================================================================
-- VISION MARINE - MIGRATION 0001: Authentication System
-- Created: 2025-09-19
-- Description: Create complete authentication system based on PRD
-- Auth Strategy: Supabase Auth + Custom Business Logic
-- =====================================================================

-- =====================================================================
-- STEP 1: CREATE ROLES TABLE (Base for permissions system)
-- =====================================================================

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(50) UNIQUE NOT NULL,
    descricao TEXT,
    nivel_acesso INTEGER NOT NULL, -- 1=lowest, 10=highest
    permissoes JSONB DEFAULT '{}', -- Store permissions as JSON
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_roles_nome ON roles(nome);
CREATE INDEX IF NOT EXISTS idx_roles_nivel ON roles(nivel_acesso);

-- =====================================================================
-- STEP 2: CREATE EMPRESAS TABLE (Companies for B2B functionality)
-- =====================================================================

CREATE TABLE IF NOT EXISTS empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    razao_social VARCHAR(255) NOT NULL,
    nome_fantasia VARCHAR(255),
    cnpj VARCHAR(18) UNIQUE NOT NULL,
    responsavel_id UUID, -- Will be referenced after usuarios creation
    email_corporativo VARCHAR(255),
    telefone VARCHAR(20),
    endereco JSONB, -- Store complete address as JSON
    setor_atuacao VARCHAR(100),
    numero_funcionarios INTEGER,
    status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'suspenso', 'trial')),
    plano VARCHAR(50) DEFAULT 'basico' CHECK (plano IN ('basico', 'premium', 'enterprise')),
    data_contrato DATE,
    data_vencimento DATE,
    configuracoes JSONB DEFAULT '{}', -- Company-specific settings
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_empresas_cnpj ON empresas(cnpj);
CREATE INDEX IF NOT EXISTS idx_empresas_status ON empresas(status);
CREATE INDEX IF NOT EXISTS idx_empresas_responsavel ON empresas(responsavel_id);

-- =====================================================================
-- STEP 3: CREATE USUARIOS TABLE (Extends Supabase auth.users)
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    -- Basic Profile (synced with auth.users)
    email VARCHAR(255) UNIQUE NOT NULL,
    nome VARCHAR(255) NOT NULL,
    cpf_cnpj VARCHAR(20), -- CPF for individuals, CNPJ for companies

    -- Business Logic Fields
    tipo_usuario VARCHAR(20) NOT NULL CHECK (tipo_usuario IN ('aluno', 'empresa', 'colaborador', 'admin_empresa', 'professor', 'super_admin')),
    empresa_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
    role_id UUID REFERENCES roles(id) NOT NULL,
    status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'suspenso', 'pendente')),

    -- Extended Profile
    avatar_url TEXT,
    telefone VARCHAR(20),
    data_nascimento DATE,
    endereco JSONB,
    configuracoes JSONB DEFAULT '{}',

    -- Tracking
    ultimo_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_tipo ON usuarios(tipo_usuario);
CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_status ON usuarios(status);
CREATE INDEX IF NOT EXISTS idx_usuarios_role ON usuarios(role_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_empresa_tipo ON usuarios(empresa_id, tipo_usuario);
CREATE INDEX IF NOT EXISTS idx_usuarios_status_tipo ON usuarios(status, tipo_usuario);

-- =====================================================================
-- STEP 4: ADD FOREIGN KEY CONSTRAINT FOR EMPRESAS
-- =====================================================================

-- Add foreign key constraint for empresas.responsavel_id after usuarios table exists
-- Note: Supabase doesn't support IF NOT EXISTS for constraints, using DO block instead
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_empresas_responsavel'
    ) THEN
        ALTER TABLE empresas ADD CONSTRAINT fk_empresas_responsavel
            FOREIGN KEY (responsavel_id) REFERENCES usuarios(id) ON DELETE SET NULL;
    END IF;
END $$;

-- =====================================================================
-- STEP 5: CREATE PERMISSIONS TABLE (Granular access control)
-- =====================================================================

CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    recurso VARCHAR(100) NOT NULL, -- e.g., 'cursos', 'usuarios', 'relatorios'
    acao VARCHAR(50) NOT NULL, -- e.g., 'create', 'read', 'update', 'delete'
    escopo VARCHAR(50) DEFAULT 'own', -- 'own', 'empresa', 'global'
    condicoes JSONB DEFAULT '{}', -- Additional conditions
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(role_id, recurso, acao)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_permissions_role ON permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_permissions_recurso ON permissions(recurso);

-- =====================================================================
-- STEP 6: CREATE SESSION MANAGEMENT TABLES
-- =====================================================================

-- Extended session tracking (complements Supabase auth sessions)
CREATE TABLE IF NOT EXISTS user_sessions_extended (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    supabase_session_id TEXT, -- Reference to Supabase session
    device_info JSONB DEFAULT '{}', -- Device fingerprint, user agent, etc.
    ip_address INET,
    login_method VARCHAR(50) DEFAULT 'email', -- email, google, microsoft, etc.
    expires_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_ext_usuario ON user_sessions_extended(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sessions_ext_supabase ON user_sessions_extended(supabase_session_id);
CREATE INDEX IF NOT EXISTS idx_sessions_ext_active ON user_sessions_extended(is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_ext_activity ON user_sessions_extended(last_activity_at);

-- =====================================================================
-- STEP 7: CREATE AUDIT AND LOGGING TABLES
-- =====================================================================

-- Security audit log
CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id VARCHAR(255),
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_audit_usuario ON audit_log(usuario_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_resource ON audit_log(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_usuario_timestamp ON audit_log(usuario_id, timestamp DESC);

-- Login attempts tracking
CREATE TABLE IF NOT EXISTS login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    success BOOLEAN NOT NULL,
    user_agent TEXT,
    failure_reason VARCHAR(100),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_timestamp ON login_attempts(timestamp);
CREATE INDEX IF NOT EXISTS idx_login_attempts_success ON login_attempts(success);

-- =====================================================================
-- STEP 8: CREATE HELPER FUNCTIONS AND TRIGGERS
-- =====================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to main tables
DROP TRIGGER IF EXISTS update_usuarios_updated_at ON usuarios;
CREATE TRIGGER update_usuarios_updated_at
    BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_empresas_updated_at ON empresas;
CREATE TRIGGER update_empresas_updated_at
    BEFORE UPDATE ON empresas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================================
-- STEP 9: INSERT DEFAULT ROLES
-- =====================================================================

-- Insert default roles for Vision Marine platform
INSERT INTO roles (nome, descricao, nivel_acesso, permissoes) VALUES
    ('super_admin', 'Administrador do Sistema', 10, '{"all": true}'),
    ('admin_empresa', 'Administrador da Empresa', 8, '{"empresa": true, "usuarios": true, "turmas": true, "relatorios": true}'),
    ('colaborador', 'Colaborador da Empresa', 6, '{"turmas": true, "materiais": true}'),
    ('professor', 'Professor/Instrutor', 5, '{"conteudo": true, "turmas_assigned": true, "relatorios_turma": true}'),
    ('aluno', 'Aluno', 2, '{"cursos_liberados": true, "progresso_proprio": true}'),
    ('visitante', 'Visitante do Site', 1, '{"publico": true}')
ON CONFLICT (nome) DO NOTHING;

-- =====================================================================
-- STEP 10: CREATE BUSINESS RULE FUNCTIONS
-- =====================================================================

-- Rule 1: Aluno B2B só pode estar vinculado a 1 empresa por vez
CREATE OR REPLACE FUNCTION check_aluno_empresa_unica()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.tipo_usuario = 'aluno' AND NEW.empresa_id IS NOT NULL THEN
        -- Check if user is already linked to another company
        IF EXISTS (
            SELECT 1 FROM usuarios
            WHERE id = NEW.id
            AND empresa_id IS NOT NULL
            AND empresa_id != NEW.empresa_id
            AND tipo_usuario = 'aluno'
        ) THEN
            RAISE EXCEPTION 'Aluno já está vinculado a outra empresa';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_aluno_empresa_trigger ON usuarios;
CREATE TRIGGER check_aluno_empresa_trigger
    BEFORE INSERT OR UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION check_aluno_empresa_unica();

-- Rule 2: Empresa deve ter pelo menos um responsável ativo
CREATE OR REPLACE FUNCTION check_empresa_responsavel()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'ativo' AND NEW.responsavel_id IS NULL THEN
        RAISE EXCEPTION 'Empresa ativa deve ter um responsável definido';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_empresa_responsavel_trigger ON empresas;
CREATE TRIGGER check_empresa_responsavel_trigger
    BEFORE INSERT OR UPDATE ON empresas
    FOR EACH ROW EXECUTE FUNCTION check_empresa_responsavel();

-- =====================================================================
-- MIGRATION COMPLETE
-- =====================================================================

-- Log migration completion
INSERT INTO audit_log (action, resource_type, new_values, timestamp, success)
VALUES ('migration_executed', 'database_schema', '{"migration": "0001_migration_auth_users_create", "version": "1.0"}', NOW(), true);