# Vision Marine - Sistema de Dupla Autenticação

## 🎯 **Implementação Completa**

Implementei o sistema de dupla autenticação conforme sua especificação:

1. **🔑 API Key Geral** (`vision-marine-api-key`) - Valida sua aplicação
2. **👤 JWT do Usuário** (`supabase-key-user`) - Identifica usuário específico

## 📋 **Headers Necessários**

### **Endpoints Públicos** (ex: reset password)
```http
vision-marine-api-key: sua-api-key
```

### **Endpoints Autenticados** (maioria)
```http
vision-marine-api-key: sua-api-key
supabase-key-user: jwt-token-do-usuario
```

## 🔧 **Arquivos Criados/Modificados**

### **1. Novo Middleware** (`src/middleware/apiAuth.ts`)
```typescript
// Três tipos de autenticação:
export async function authenticateRequest()     // API Key + User JWT
export async function validateApiKey()         // Apenas API Key
export async function validateUserToken()      // Apenas User JWT
```

### **2. Configuração Atualizada** (`src/config/environment.ts`)
```typescript
// Novas variáveis obrigatórias:
VISION_MARINE_API_KEY: z.string().min(1, 'VISION_MARINE_API_KEY is required')
FRONTEND_URL: z.string().url('Invalid FRONTEND_URL').default('http://localhost:3000')
```

### **3. Rotas Atualizadas**
- `src/routes/auth.ts` - Usa novo sistema de autenticação
- `src/routes/empresas.ts` - Atualizado para dupla auth

### **4. Documentação**
- `docs/API_AUTHENTICATION.md` - Guia completo de implementação
- `docs/DUAL_AUTH_SUMMARY.md` - Este resumo
- `.env.example` - Variáveis atualizadas

## 🌐 **Como Usar no Frontend**

### **1. Cliente API**
```typescript
// lib/api.ts
class VisionMarineAPI {
  // Para endpoints públicos
  async requestPublic(endpoint, options) {
    return fetch(endpoint, {
      headers: {
        'vision-marine-api-key': this.apiKey,
        ...options.headers
      }
    })
  }

  // Para endpoints autenticados
  async requestAuthenticated(endpoint, userToken, options) {
    return fetch(endpoint, {
      headers: {
        'vision-marine-api-key': this.apiKey,
        'supabase-key-user': userToken,
        ...options.headers
      }
    })
  }
}
```

### **2. Exemplos de Chamadas**

#### **Reset de Senha (API Key apenas)**
```typescript
const response = await api.requestPublic('/api/v1/auth/reset-password', {
  method: 'POST',
  body: JSON.stringify({ email: 'user@example.com' })
})
```

#### **Buscar Perfil (API Key + User JWT)**
```typescript
const { data: { session } } = await supabase.auth.getSession()
const response = await api.requestAuthenticated('/api/v1/auth/profile', session.access_token)
```

#### **Criar Empresa (Admin)**
```typescript
const response = await api.requestAuthenticated('/api/v1/empresas', adminToken, {
  method: 'POST',
  body: JSON.stringify(empresaData)
})
```

## 🔐 **Fluxo de Autenticação**

### **B2C (Self-Service)**
```
1. Frontend: supabase.auth.signUp() → JWT
2. Frontend: Guarda JWT token
3. Frontend: api.requestAuthenticated(endpoint, jwt)
4. Backend: Valida API Key + JWT
5. Backend: Retorna dados filtrados por RLS
```

### **B2B (Admin Invitation)**
```
1. Admin Frontend: api.requestAuthenticated('/auth/users', adminJWT)
2. Backend: Valida API Key + Admin JWT
3. Backend: Envia convite via Supabase
4. User: Aceita convite no frontend
5. User: Define senha via Supabase
6. User: Login normal com JWT
```

### **Reset de Senha**
```
1. Frontend: api.requestPublic('/auth/reset-password')
2. Backend: Valida apenas API Key
3. Backend: Envia email via Supabase
4. User: Clica link no email
5. Frontend: supabase.auth.updateUser({ password })
```

## ⚙️ **Configuração Necessária**

### **Backend (.env)**
```env
# Existentes
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# NOVOS - Obrigatórios
VISION_MARINE_API_KEY=vm_api_sua_chave_secreta_aqui
FRONTEND_URL=http://localhost:3000
```

### **Frontend (.env.local)**
```env
# Supabase (existentes)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...

# NOVOS - Para API calls
NEXT_PUBLIC_VISION_MARINE_API_KEY=vm_api_sua_chave_secreta_aqui
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## 🛡️ **Segurança**

### **Validações Automáticas**
1. ✅ **API Key válida** - Confirma que é sua aplicação
2. ✅ **JWT válido** - Token não expirado e assinado pelo Supabase
3. ✅ **Usuário existe** - Perfil encontrado na tabela `usuarios`
4. ✅ **Usuário ativo** - Status não é 'inativo' ou 'suspenso'
5. ✅ **RLS aplicado** - Dados filtrados automaticamente
6. ✅ **Audit log** - Todas as ações registradas

### **Responses de Erro**
```json
// API Key
{ "code": "MISSING_API_KEY", "statusCode": 401 }
{ "code": "INVALID_API_KEY", "statusCode": 401 }

// User JWT
{ "code": "MISSING_USER_TOKEN", "statusCode": 401 }
{ "code": "INVALID_TOKEN", "statusCode": 401 }

// Business Rules
{ "code": "USER_NOT_FOUND", "statusCode": 404 }
{ "code": "ACCOUNT_INACTIVE", "statusCode": 403 }
```

## 🚀 **Compatibilidade**

### **✅ Mantido (100% compatível)**
- ✅ **RLS Policies** - Continuam funcionando
- ✅ **Permissions Middleware** - Intacto
- ✅ **Business Functions** - Inalteradas
- ✅ **Audit Logging** - Funcional
- ✅ **Database Schema** - Nenhuma mudança

### **🔄 Mudado (Breaking Changes)**
- ❌ **Authorization: Bearer** - Removido
- ✅ **vision-marine-api-key** - Novo header obrigatório
- ✅ **supabase-key-user** - Novo header para JWT

## 📊 **Endpoints Atualizados**

| Endpoint | Antes | Agora |
|----------|--------|--------|
| `POST /auth/reset-password` | N/A | `vision-marine-api-key` |
| `GET /auth/profile` | `Authorization: Bearer` | `vision-marine-api-key` + `supabase-key-user` |
| `POST /auth/users` | `Authorization: Bearer` | `vision-marine-api-key` + `supabase-key-user` |
| `POST /auth/resend-invitation` | N/A | `vision-marine-api-key` + `supabase-key-user` |
| `GET /empresas` | `Authorization: Bearer` | `vision-marine-api-key` + `supabase-key-user` |

## 🧪 **Testing**

### **cURL Examples**
```bash
# Endpoint público
curl -X POST http://localhost:3000/api/v1/auth/reset-password \
  -H "vision-marine-api-key: sua-api-key" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'

# Endpoint autenticado
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "vision-marine-api-key: sua-api-key" \
  -H "supabase-key-user: jwt-do-usuario"
```

O sistema agora está **100% implementado** conforme sua especificação! 🎯

- ✅ **API Key geral** valida sua aplicação
- ✅ **JWT do usuário** identifica usuário específico
- ✅ **Frontend-first auth** com Supabase nativo
- ✅ **Reset de senha** funcional
- ✅ **Sistema B2B** com convites
- ✅ **Documentação completa**