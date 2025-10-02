# Vision Marine - Supabase Integration Guide

This document describes the complete Supabase authentication and RLS (Row Level Security) integration implemented for the Vision Marine backend.

## Overview

The Vision Marine backend now uses Supabase for:
- **Authentication**: JWT token validation via Supabase Auth
- **Database**: PostgreSQL with RLS policies for multi-tenant security
- **Business Logic**: Database functions for complex operations
- **Permissions**: Granular permission system based on roles and scopes

## Architecture

### Database Schema
The database consists of the following main tables:
- `roles` - Permission roles (super_admin, admin_empresa, colaborador, professor, aluno, visitante)
- `empresas` - Company/organization management
- `usuarios` - User profiles (extends auth.users)
- `permissions` - Granular permission definitions
- `audit_log` - Security audit trail
- `user_sessions_extended` - Extended session tracking
- `login_attempts` - Login monitoring

### Authentication Flow (Dual Authentication)
1. **Frontend-first**: Bubble.io → `supabase.auth.signIn()` → JWT
2. **API Calls**: Headers → `vision-marine-api-key` + `supabase-key-user`
3. **Backend validation**:
   - Validates API key (application authentication)
   - Validates JWT token via `authService.validateToken()`
   - Loads user business profile via `authService.getUserProfile()`
4. **RLS policies**: Automatically filter data based on user context

## File Structure

```
src/
├── config/
│   └── database.ts          # Supabase client configuration
├── middleware/
│   ├── auth.ts             # Authentication middleware
│   └── permissions.ts      # Permission-based authorization
├── services/
│   ├── authService.ts      # Supabase auth integration
│   └── businessService.ts  # Database function wrappers
├── types/
│   └── supabase.ts        # Generated TypeScript types
└── plugins/
    └── supabase.ts        # Fastify Supabase plugin
```

## Usage Examples

### Authentication Middleware

```typescript
import { authenticateUser } from '@/middleware/auth';

// Require authentication for all routes in a group
fastify.addHook('preHandler', authenticateUser);

// Access user data in route handlers
fastify.get('/profile', async (request, reply) => {
  const user = request.user; // User data attached by middleware
  return { user };
});
```

### Permission-Based Authorization

```typescript
import { Permissions, requireSuperAdmin } from '@/middleware/permissions';

// Require specific permission
fastify.get('/empresas', {
  preHandler: [Permissions.COMPANIES_READ],
}, handler);

// Require super admin access
fastify.post('/empresas', {
  preHandler: [requireSuperAdmin()],
}, handler);

// Custom permission check
fastify.put('/users/:id', {
  preHandler: [requirePermission('usuarios', 'update')],
}, handler);
```

### Database Functions

```typescript
import { businessService } from '@/services/businessService';

// Create company with admin user
const result = await businessService.createEmpresaWithAdmin({
  p_razao_social: 'Company Name',
  p_cnpj: '12.345.678/0001-90',
  p_admin_email: 'admin@company.com',
  p_admin_nome: 'Admin User',
});

// Check user permissions
const hasPermission = await businessService.checkUserPermission(
  'usuarios', 'create', empresaId
);

// Get user profile
const profile = await businessService.getUserProfile();
```

### RLS Automatic Filtering

```typescript
// This query automatically filters based on user permissions via RLS
const { data } = await fastify.supabase
  .from('usuarios')
  .select('*')
  .eq('status', 'ativo');

// Super admins see all users
// Company admins see only users in their company
// Regular users see only their own data
```

## Permission System

### Roles Hierarchy
1. **super_admin** (level 10) - Full system access
2. **admin_empresa** (level 8) - Company management
3. **colaborador** (level 6) - Company employee
4. **professor** (level 5) - Course instructor
5. **aluno** (level 2) - Student
6. **visitante** (level 1) - Public access

### Permission Scopes
- **own** - User's own data only
- **empresa** - Company-wide access
- **global** - System-wide access

### Examples
```typescript
// Define custom permissions
export function requireCourseAccess() {
  return requirePermission('cursos', 'read');
}

// Check multiple conditions
export function requireCourseEdit() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const hasPermission = await businessService.checkUserPermission(
      'cursos', 'update', request.params.empresa_id
    );

    if (!hasPermission) {
      throw new AppError('Insufficient permissions', 403);
    }
  };
}
```

## Database Functions

### User Management
- `get_user_profile(p_user_id?)` - Get user with related data
- `update_user_profile(...)` - Update user profile
- `get_user_role()` - Get current user's role
- `get_user_empresa_id()` - Get current user's company ID

### Permission Checks
- `check_user_permission(p_recurso, p_acao, p_target_empresa_id?)` - Check specific permission
- `is_super_admin()` - Check if user is super admin
- `is_admin_empresa()` - Check if user is company admin

### Business Operations
- `create_empresa_with_admin(...)` - Create company with admin user
- `link_user_to_empresa(...)` - Link user to company
- `validate_b2b_rules(...)` - Validate B2B business rules

## Security Features

### Row Level Security (RLS)
All tables have RLS policies that automatically filter data based on:
- User role and access level
- Company association
- Resource ownership

### Audit Logging
All user actions are automatically logged to `audit_log` table with:
- User ID and action performed
- Resource type and ID
- Old and new values (for updates)
- IP address and user agent
- Timestamp and success status

### Session Tracking
Extended session information stored in `user_sessions_extended`:
- Device fingerprinting
- IP address tracking
- Login method (email, google, microsoft)
- Activity timestamps

## Error Handling

The system uses standardized error responses:

```typescript
{
  "code": "INSUFFICIENT_PERMISSIONS",
  "message": "Insufficient permissions for update on usuarios",
  "statusCode": 403
}
```

Common error codes:
- `UNAUTHORIZED` - Missing or invalid token
- `INSUFFICIENT_PERMISSIONS` - Permission denied
- `USER_NOT_FOUND` - User profile not found
- `ACCOUNT_INACTIVE` - User account not active
- `B2B_RULES_VIOLATION` - Business rule validation failed

## Testing the Integration

### Authentication Test
```bash
# Get token from Supabase Auth (frontend)
export TOKEN="your_jwt_token_here"

# Test authenticated endpoint
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/empresas
```

### Permission Test
```bash
# Test as super admin
curl -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -X POST http://localhost:3000/api/v1/empresas \
  -H "Content-Type: application/json" \
  -d '{"razao_social":"Test Company","cnpj":"12.345.678/0001-90",...}'

# Test as regular user (should fail)
curl -H "Authorization: Bearer $USER_TOKEN" \
  -X POST http://localhost:3000/api/v1/empresas
```

## Best Practices

1. **Always use middleware**: Apply `authenticateUser` to protected routes
2. **Prefer permission middleware**: Use `Permissions.*` constants for common operations
3. **Leverage RLS**: Let database handle data filtering automatically
4. **Use business functions**: Call database functions for complex operations
5. **Handle errors gracefully**: Use `AppError` for consistent error responses
6. **Log security events**: Audit logging is automatic but can be extended

## Migration Notes

The integration required these database migrations:
1. `0001_migration_auth_users_create.sql` - Base schema
2. `0002_migration_rls_policies.sql` - RLS policies
3. `0003_migration_auth_integration.sql` - Auth integration

All migrations have been applied successfully to the Supabase project.