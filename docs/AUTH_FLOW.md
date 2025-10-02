# Vision Marine - Fluxo de Autenticação (Dual Auth)

## 🎯 **Sistema de Dupla Autenticação**

O Vision Marine utiliza **dupla autenticação** para máxima segurança:
1. **🔑 API Key Geral** (`vision-marine-api-key`) - Valida aplicação
2. **👤 JWT do Usuário** (`supabase-key-user`) - Identifica usuário específico

**Frontend-first authentication** usando métodos nativos do Supabase com headers de segurança obrigatórios.

## 🔐 Como Funciona a Autenticação

### **Frontend (Cliente) - Método Nativo Supabase + Headers**

#### 1. **Cadastro B2C (Self-Service)**
```javascript
// Frontend
const { data, error } = await supabase.auth.signUp({
  email: 'joao@email.com',
  password: 'senha123',
  options: {
    data: {
      nome: 'João Silva',
      telefone: '11999999999'
    }
  }
})

// ✅ Supabase automaticamente:
// 1. Cria user em auth.users
// 2. Trigger chama handle_new_user()
// 3. Cria registro em public.usuarios
```

#### 2. **Login**
```javascript
// Frontend
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'joao@email.com',
  password: 'senha123'
})

// ✅ Recebe JWT token
const token = data.session.access_token
```

#### 3. **Usando JWT no Backend com Dual Auth**
```javascript
// Frontend - Chamadas para API (NOVO: Headers obrigatórios)
fetch('/api/v1/auth/profile', {
  headers: {
    'vision-marine-api-key': process.env.NEXT_PUBLIC_VISION_MARINE_API_KEY,
    'supabase-key-user': token,
    'Content-Type': 'application/json'
  }
})
```

#### 4. **Reset de Senha (Endpoint Público)**
```javascript
// Opção 1: Frontend direto via Supabase
const { error } = await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: `${window.location.origin}/auth/reset-password`,
})

// Opção 2: Via backend (apenas API Key)
fetch('/api/v1/auth/reset-password', {
  method: 'POST',
  headers: {
    'vision-marine-api-key': process.env.NEXT_PUBLIC_VISION_MARINE_API_KEY,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ email })
})

// Frontend - Atualizar senha (na página de reset)
const { error } = await supabase.auth.updateUser({
  password: newPassword,
})
```

### **Backend - Validação Dual Auth + Dados de Negócio**

#### 1. **Middleware de Dupla Autenticação (ATUALIZADO)**
```typescript
// src/middleware/apiAuth.ts
export async function authenticateRequest(request: FastifyRequest) {
  // 1. Valida API Key obrigatória
  const apiKey = request.headers['vision-marine-api-key'] as string;
  if (!apiKey || apiKey !== config.VISION_MARINE_API_KEY) {
    throw new AppError('Invalid API key', 401, 'INVALID_API_KEY');
  }

  // 2. Valida JWT do usuário
  const userToken = request.headers['supabase-key-user'] as string;
  if (!userToken) {
    throw new AppError('Missing user token', 401, 'MISSING_USER_TOKEN');
  }

  // 3. Valida token com Supabase
  const supabaseUser = await authService.validateToken(userToken);

  // 4. Busca perfil de negócio
  const userProfile = await authService.getUserProfile(supabaseUser.id);

  // 5. Anexa ao request
  request.user = userProfile.user;
}
```

#### 2. **Endpoints com Dual Auth**
```typescript
// POST /api/v1/auth/reset-password (APENAS API KEY)
server.post('/reset-password', {
  preHandler: [validateApiKey], // Apenas API Key
}, authController.requestPasswordReset)

requestPasswordReset: async (email: string, redirectTo?: string) => {
  const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo || `${process.env.FRONTEND_URL}/auth/reset-password`,
  });
}

// POST /api/v1/auth/users (API KEY + JWT)
server.post('/users', {
  preHandler: [authenticateRequest], // Dual Auth
}, authController.createUser)

createUserByAdmin: async (userData, adminId) => {
  const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    userData.email,
    {
      redirectTo: `${process.env.FRONTEND_URL}/auth/invite-callback`,
      data: {
        nome: userData.nome,
        tipo_usuario: userData.tipo_usuario,
        empresa_id: userData.empresa_id,
        role_id: userData.role_id,
      },
    }
  );
}

// POST /api/v1/auth/resend-invitation (API KEY + JWT)
server.post('/resend-invitation', {
  preHandler: [authenticateRequest], // Dual Auth
}, authController.resendInvitation)

resendInvitation: async (email: string, adminId: string) => {
  const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.FRONTEND_URL}/auth/invite-callback`,
  });
}
```

## 🏢 **Novo Fluxo B2B (Admin convida usuários)**

### **Backend: Envio de Convite**
```typescript
// Admin chama: POST /api/v1/auth/users
createUserByAdmin: async (userData, adminId) => {
  // 1. Verifica se admin tem permissão
  const admin = await verificarPermissaoAdmin(adminId);

  // 2. Envia convite via Supabase (não cria senha ainda)
  const { data: authData } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    userData.email,
    {
      redirectTo: `${process.env.FRONTEND_URL}/auth/invite-callback`,
      data: {
        nome: userData.nome,
        tipo_usuario: userData.tipo_usuario,
        empresa_id: userData.empresa_id,
        role_id: userData.role_id,
        invited_by: adminId,
      },
    }
  );

  // 3. Perfil será criado automaticamente via trigger quando user aceitar convite
  return { message: 'Convite enviado por email!' };
}
```

### **Frontend: Usuário Aceita Convite**
```typescript
// páginas/auth/invite-callback.tsx
// Usuário clica link no email e é direcionado aqui

useEffect(() => {
  const handleInviteAcceptance = async () => {
    // Supabase automaticamente processa o convite
    const { data, error } = await supabase.auth.getSession();

    if (data.session) {
      // Usuário já está logado, redirecionar para definir senha
      router.push('/auth/set-password');
    } else {
      // Algo deu errado com o convite
      router.push('/auth/login?error=invalid_invite');
    }
  };

  handleInviteAcceptance();
}, []);

// Página para definir senha inicial
const setInitialPassword = async (password: string) => {
  const { error } = await supabase.auth.updateUser({
    password: password,
  });

  if (!error) {
    // Senha definida, usuário está pronto
    router.push('/dashboard');
  }
};
```

## 🔄 **Fluxos Completos**

### **Fluxo B2C (Frontend-First + Dual Auth)**
```
1. Usuario -> Frontend: Preenche formulário
2. Frontend -> Supabase: signUp()
3. Supabase -> Database: trigger handle_new_user()
4. Database -> usuarios: INSERT automático
5. Supabase -> Usuario: Email de confirmação
6. Usuario -> Email: Clica link
7. Frontend -> Supabase: signIn()
8. Supabase -> Frontend: JWT token
9. Frontend -> Backend: API calls com headers:
   - vision-marine-api-key: API_KEY
   - supabase-key-user: JWT_TOKEN
10. Backend -> Middleware: Valida API Key + JWT
11. Backend -> Supabase: getUser(token)
12. Backend -> Database: SELECT usuarios + empresas + roles
13. Backend -> Frontend: Dados completos
```

### **Fluxo B2B (Admin + Dual Auth)**
```
1. Admin -> Frontend: Cria usuário
2. Frontend -> Backend: POST /api/v1/auth/users com headers:
   - vision-marine-api-key: API_KEY
   - supabase-key-user: ADMIN_JWT_TOKEN
3. Backend -> Middleware: Valida API Key + Admin JWT
4. Backend -> Supabase Admin: inviteUserByEmail()
5. Supabase -> Database: trigger handle_new_user()
6. Database -> usuarios: INSERT automático
7. Supabase -> Usuario: Email de convite
8. Usuario -> Email: Clica convite
9. Frontend -> Supabase: signIn()
10. [Continua igual ao fluxo B2C]
```

## 🎯 **Pontos Importantes**

### **1. Triggers Automáticos**
- **`on_auth_user_created`**: Cria usuario quando auth.users é inserido
- **`sync_user_metadata`**: Sincroniza dados entre auth.users e usuarios

### **2. RLS Automático**
- Políticas aplicadas automaticamente baseadas no `auth.uid()`
- Usuário só vê dados que tem permissão

### **3. Session Management**
- Frontend gerencia refresh tokens automaticamente
- Backend apenas valida JWT quando necessário

### **4. Logout**
```javascript
// Frontend
await supabase.auth.signOut()

// ✅ Invalida tokens automaticamente
// ✅ Remove sessão local
// ✅ Trigger de cleanup no banco
```

## 🛠 **Configuração Necessária**

### **Frontend (.env.local)**
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Vision Marine API
NEXT_PUBLIC_VISION_MARINE_API_KEY=vm_api_sua_chave_secreta_aqui
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### **Backend (.env)**
```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Vision Marine API (NOVO)
VISION_MARINE_API_KEY=vm_api_sua_chave_secreta_aqui
FRONTEND_URL=http://localhost:3000
```

### **Supabase Client (Frontend)**
```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)
```

## 🔍 **Diferenças Importantes**

| Aspecto | Frontend (Nativo) | Backend (Admin) | Headers Necessários |
|---------|-------------------|-----------------|---------------------|
| **Método** | `signUp()`, `signIn()` | `admin.inviteUserByEmail()` | API Key + JWT |
| **Token** | Anon Key | Service Role Key | Dual Headers |
| **Sessão** | Gerenciada pelo Supabase | Apenas validação | Headers obrigatórios |
| **RLS** | Aplicado automaticamente | Aplicado automaticamente | Filtrado por usuário |
| **Uso** | B2C Self-Service | B2B Admin Management | Toda comunicação API |

A autenticação **sempre começa no Supabase** (seja frontend ou backend), mas o **gerenciamento de sessão** fica no frontend com tokens JWT. Toda comunicação com a API backend requer **dupla autenticação** (API Key + JWT) para máxima segurança.