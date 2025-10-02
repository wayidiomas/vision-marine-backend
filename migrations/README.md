# Vision Marine - Database Migrations

Este diretório contém as migrações do banco de dados para o projeto Vision Marine.

## Migrações Aplicadas

### 0001_migration_auth_users_create.sql ✅ APLICADA

**Data de Aplicação:** 2025-09-19
**Status:** Completa

#### Estrutura Criada:

1. **`roles`** - Sistema de permissões hierárquicas
   - 6 roles padrão: super_admin (nível 10) até visitante (nível 1)
   - Permissões em JSON flexível

2. **`empresas`** - Gestão de empresas B2B
   - CNPJ único, razão social, responsável
   - Planos: básico, premium, enterprise
   - Status: ativo, inativo, suspenso, trial

3. **`usuarios`** - Extensão do auth.users do Supabase
   - Tipos: aluno, empresa, colaborador, admin_empresa, professor, super_admin
   - Vinculação com empresas e roles
   - Perfil estendido com CPF/CNPJ, telefone, endereço

4. **`permissions`** - Controle granular de acesso
   - Recurso + Ação + Escopo (own/empresa/global)
   - Condições adicionais em JSON

5. **`user_sessions_extended`** - Gestão avançada de sessões
   - Device fingerprinting, IP tracking
   - Métodos de login (email, google, microsoft)

6. **`audit_log`** - Auditoria de segurança
   - Log de todas as ações do sistema
   - Valores antigos/novos, IP, user agent

7. **`login_attempts`** - Monitoramento de login
   - Tentativas bem-sucedidas e falhadas
   - Análise de segurança e detecção de ataques

#### Funcionalidades Implementadas:

- ✅ **Triggers automáticos** para updated_at
- ✅ **Regras de negócio**:
  - Aluno B2B só pode estar em 1 empresa
  - Empresa ativa precisa ter responsável
- ✅ **Índices otimizados** para performance
- ✅ **Foreign keys** e constraints de integridade

#### Observações Técnicas:

- **Constraint Fix:** Supabase não suporta `IF NOT EXISTS` para constraints
- **Aplicação:** Migração foi dividida em 7 partes para evitar timeouts
- **Dados Iniciais:** 6 roles padrão inseridos automaticamente

## Como Aplicar Futuras Migrações

```bash
# Gerar types do Supabase
npm run migration:generate

# Aplicar migration manual via Supabase Dashboard ou CLI
supabase db push
```

## Estrutura de Permissões

```json
{
  "super_admin": {"all": true},
  "admin_empresa": {"empresa": true, "usuarios": true, "turmas": true, "relatorios": true},
  "colaborador": {"turmas": true, "materiais": true},
  "professor": {"conteudo": true, "turmas_assigned": true, "relatorios_turma": true},
  "aluno": {"cursos_liberados": true, "progresso_proprio": true},
  "visitante": {"publico": true}
}
```