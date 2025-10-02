# Vision Marine - Sistema de Dupla Autenticação

## 🔐 **Arquitetura de Autenticação**

O sistema Vision Marine utiliza **dupla autenticação** para máxima segurança:

1. **🔑 API Key Geral** (`vision-marine-api-key`) - Valida que é sua aplicação
2. **👤 JWT do Usuário** (`supabase-key-user`) - Identifica o usuário específico

## 📋 **Headers Obrigatórios**

### **Para Endpoints Públicos (ex: reset password)**
```http
POST /api/v1/auth/reset-password
vision-marine-api-key: sua-api-key-geral
Content-Type: application/json

{
  "email": "user@example.com"
}
```

### **Para Endpoints Autenticados (maioria)**
```http
GET /api/v1/auth/profile
vision-marine-api-key: sua-api-key-geral
supabase-key-user: jwt-token-do-usuario
Content-Type: application/json
```

## 🔧 **Configuração Backend**

### **Variáveis de Ambiente**
```env
# API Key da Vision Marine (gerada por você)
VISION_MARINE_API_KEY=vm_api_12345abcdef...

# Supabase (existentes)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1...

# Frontend URL (para redirects)
FRONTEND_URL=http://localhost:3000
```

### **Middleware Disponíveis**
```typescript
// 1. Dupla autenticação (API Key + User JWT)
import { authenticateRequest } from '@/middleware/apiAuth'
fastify.addHook('preHandler', authenticateRequest)

// 2. Apenas API Key (endpoints públicos)
import { validateApiKey } from '@/middleware/apiAuth'
server.post('/endpoint', { preHandler: [validateApiKey] }, handler)

// 3. Apenas User JWT (uso interno)
import { validateUserToken } from '@/middleware/apiAuth'
server.get('/internal', { preHandler: [validateUserToken] }, handler)
```

## 🌐 **Implementação Frontend**

### **1. Configuração do Cliente**
```typescript
// lib/api.ts
export class VisionMarineAPI {
  private apiKey: string
  private baseURL: string

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_VISION_MARINE_API_KEY!
    this.baseURL = process.env.NEXT_PUBLIC_API_URL!
  }

  // Método para chamadas sem usuário (API Key only)
  async requestPublic(endpoint: string, options: RequestInit = {}) {
    return fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'vision-marine-api-key': this.apiKey,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  }

  // Método para chamadas autenticadas (API Key + User JWT)
  async requestAuthenticated(endpoint: string, userToken: string, options: RequestInit = {}) {
    return fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'vision-marine-api-key': this.apiKey,
        'supabase-key-user': userToken,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  }
}

export const api = new VisionMarineAPI()
```

### **2. Hook de Autenticação**
```typescript
// hooks/useAuth.ts
import { useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { api } from '@/lib/api'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.access_token) {
        fetchUserProfile(session.access_token)
      }
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session)
        setUser(session?.user ?? null)

        if (session?.access_token) {
          await fetchUserProfile(session.access_token)
        } else {
          setUserProfile(null)
        }
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const fetchUserProfile = async (token: string) => {
    try {
      const response = await api.requestAuthenticated('/api/v1/auth/profile', token)

      if (response.ok) {
        const profile = await response.json()
        setUserProfile(profile)
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  return {
    user,
    session,
    userProfile,
    loading,
    token: session?.access_token,
  }
}
```

### **3. Exemplos de Uso**

#### **Reset de Senha (API Key apenas)**
```typescript
// services/auth.ts
import { api } from '@/lib/api'

export async function requestPasswordReset(email: string) {
  const response = await api.requestPublic('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })

  if (!response.ok) {
    throw new Error('Failed to send password reset email')
  }

  return response.json()
}
```

#### **Buscar Perfil (API Key + User JWT)**
```typescript
// services/user.ts
import { api } from '@/lib/api'

export async function getUserProfile(token: string) {
  const response = await api.requestAuthenticated('/api/v1/auth/profile', token)

  if (!response.ok) {
    throw new Error('Failed to fetch user profile')
  }

  return response.json()
}
```

#### **Criar Empresa (Admin)**
```typescript
// services/companies.ts
import { api } from '@/lib/api'

export async function createCompany(companyData: any, adminToken: string) {
  const response = await api.requestAuthenticated('/api/v1/empresas', adminToken, {
    method: 'POST',
    body: JSON.stringify(companyData),
  })

  if (!response.ok) {
    throw new Error('Failed to create company')
  }

  return response.json()
}
```

### **4. React Component Example**
```typescript
// components/UserProfile.tsx
import { useAuth } from '@/hooks/useAuth'
import { getUserProfile } from '@/services/user'

export function UserProfile() {
  const { user, token, userProfile, loading } = useAuth()

  if (loading) return <div>Loading...</div>
  if (!user) return <div>Please log in</div>

  return (
    <div>
      <h1>Welcome, {userProfile?.user?.nome}</h1>
      <p>Email: {user.email}</p>
      <p>Type: {userProfile?.user?.tipo_usuario}</p>
      {userProfile?.user?.empresa && (
        <p>Company: {userProfile.user.empresa.razao_social}</p>
      )}
    </div>
  )
}
```

## 🔒 **Segurança**

### **Validação de Headers**
```typescript
// O middleware verifica automaticamente:
1. ✅ vision-marine-api-key é válida
2. ✅ supabase-key-user é um JWT válido
3. ✅ JWT não expirou
4. ✅ Usuário existe no banco
5. ✅ Usuário está ativo
6. ✅ Perfil de negócio carregado
```

### **Respostas de Erro**
```json
// API Key missing ou inválida
{
  "code": "MISSING_API_KEY" | "INVALID_API_KEY",
  "message": "Missing/Invalid API key",
  "statusCode": 401
}

// User token missing ou inválido
{
  "code": "MISSING_USER_TOKEN" | "INVALID_TOKEN",
  "message": "Missing/Invalid user token",
  "statusCode": 401
}

// Usuário não encontrado ou inativo
{
  "code": "USER_NOT_FOUND" | "ACCOUNT_INACTIVE",
  "message": "User not found or account inactive",
  "statusCode": 404 | 403
}
```

## 🛠 **Testing**

### **Teste com cURL**
```bash
# Endpoint público (apenas API Key)
curl -X POST http://localhost:3000/api/v1/auth/reset-password \
  -H "vision-marine-api-key: sua-api-key" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'

# Endpoint autenticado (API Key + User JWT)
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "vision-marine-api-key: sua-api-key" \
  -H "supabase-key-user: jwt-token-do-usuario"
```

### **Teste com Postman**
```
Headers:
vision-marine-api-key: sua-api-key-aqui
supabase-key-user: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Body (para POST/PUT):
{
  "campo": "valor"
}
```

## 📊 **Fluxo Completo**

```
1. Frontend: supabase.auth.signUp() → JWT token
2. Frontend: Guarda JWT token
3. Frontend: api.requestAuthenticated(endpoint, token)
4. Backend: Valida API Key + JWT
5. Backend: Carrega perfil do usuário
6. Backend: Executa lógica + aplica RLS
7. Backend: Retorna dados filtrados
8. Frontend: Processa resposta
```

Este sistema garante que:
- ✅ Apenas sua aplicação pode acessar a API
- ✅ Usuários estão sempre autenticados
- ✅ RLS filtra dados automaticamente
- ✅ Auditoria completa de acessos