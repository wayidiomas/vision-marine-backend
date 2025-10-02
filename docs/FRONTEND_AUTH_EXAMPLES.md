# Vision Marine - Frontend Authentication Examples

## 🎯 **Novo Fluxo: Frontend-First Authentication**

A autenticação agora funciona diretamente no frontend via Supabase, com o backend apenas para validação e lógica de negócio.

## 📋 **Setup do Frontend**

### **1. Instalação**
```bash
npm install @supabase/supabase-js
```

### **2. Configuração do Cliente**
```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database' // Usar os tipos gerados

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

// Hook para acessar em React
export function useSupabase() {
  return supabase
}
```

## 🔐 **Implementações de Autenticação**

### **1. Cadastro B2C (Self-Service)**
```typescript
// src/services/auth.ts
import { supabase } from '@/lib/supabase'

export async function signUpUser(data: {
  email: string
  password: string
  nome: string
  telefone?: string
}) {
  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: {
        nome: data.nome,
        telefone: data.telefone,
        tipo_usuario: 'aluno', // Default para B2C
      },
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  return authData
}
```

### **2. Login**
```typescript
export async function signInUser(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  return data
}
```

### **3. Reset de Senha**
```typescript
export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  })

  if (error) {
    throw new Error(error.message)
  }

  return { message: 'Email de recuperação enviado!' }
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) {
    throw new Error(error.message)
  }

  return { message: 'Senha atualizada com sucesso!' }
}
```

### **4. Logout**
```typescript
export async function signOut() {
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(error.message)
  }
}
```

## 🏢 **Fluxo B2B (Admin cria usuários)**

### **1. Admin Cria Usuário (Bubble.io)**
```typescript
// Bubble.io API Connector para admin
export async function createUserByAdmin(
  userData: {
    email: string
    nome: string
    tipo_usuario: string
    empresa_id?: string
    role_id: string
  },
  adminJwtToken: string
) {
  const response = await fetch('/api/v1/auth/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'vision-marine-api-key': process.env.VISION_MARINE_API_KEY,
      'supabase-key-user': adminJwtToken, // JWT do admin logado
    },
    body: JSON.stringify(userData),
  })

  if (!response.ok) {
    throw new Error('Failed to create user')
  }

  return response.json()
}
```

### **2. Usuário Recebe Convite**
```typescript
// Usuário criado pelo admin precisa definir senha
export async function setInitialPassword(
  email: string,
  password: string,
  token: string // Token do email de convite
) {
  // Primeiro, verifica o token do convite
  const { error: verifyError } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'invite',
  })

  if (verifyError) {
    throw new Error('Token de convite inválido')
  }

  // Depois atualiza a senha
  const { error } = await supabase.auth.updateUser({
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  return { message: 'Senha definida com sucesso!' }
}
```

## 🔄 **Integração com Backend**

### **1. Auth Context Provider**
```typescript
// src/contexts/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  userProfile: any | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (data: any) => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchUserProfile(session.access_token)
      }
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      setUser(session?.user ?? null)

      if (session?.user) {
        await fetchUserProfile(session.access_token)
      } else {
        setUserProfile(null)
      }

      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchUserProfile = async (token: string) => {
    try {
      const response = await fetch('/api/v1/auth/profile', {
        headers: {
          'vision-marine-api-key': process.env.NEXT_PUBLIC_VISION_MARINE_API_KEY,
          'supabase-key-user': token,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const profile = await response.json()
        setUserProfile(profile)
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      throw error
    }
  }

  const signUp = async (data: any) => {
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          nome: data.nome,
          telefone: data.telefone,
        },
      },
    })

    if (error) {
      throw error
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      throw error
    }
  }

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })

    if (error) {
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        userProfile,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
```

### **2. Protected Routes**
```typescript
// src/components/ProtectedRoute.tsx
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
    }
  }, [user, loading, router])

  if (loading) {
    return <div>Loading...</div>
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
```

### **3. Callback Handler**
```typescript
// pages/auth/callback.tsx
import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '@/lib/supabase'

export default function AuthCallback() {
  const router = useRouter()

  useEffect(() => {
    const handleAuthCallback = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (error) {
        console.error('Error during auth callback:', error)
        router.push('/auth/login?error=callback_error')
        return
      }

      if (data.session) {
        // Get user profile to determine redirect
        try {
          const response = await fetch('/api/v1/auth/profile', {
            headers: {
              'vision-marine-api-key': process.env.NEXT_PUBLIC_VISION_MARINE_API_KEY,
              'supabase-key-user': data.session.access_token,
              'Content-Type': 'application/json',
            },
          })

          if (response.ok) {
            const profile = await response.json()
            router.push(profile.redirectTo || '/dashboard')
          } else {
            router.push('/dashboard')
          }
        } catch (error) {
          console.error('Error fetching profile:', error)
          router.push('/dashboard')
        }
      } else {
        router.push('/auth/login')
      }
    }

    handleAuthCallback()
  }, [router])

  return <div>Processando autenticação...</div>
}
```

## 🔧 **Templates de Email Supabase**

### **Reset Password Template**
No painel do Supabase (Authentication > Email Templates):

```html
<h2>Redefinir Senha - Vision Marine</h2>

<p>Você solicitou a redefinição de sua senha na plataforma Vision Marine.</p>

<p>Clique no link abaixo para criar uma nova senha:</p>

<p>
  <a
    href="{{ .SiteURL }}/auth/reset-password?token_hash={{ .TokenHash }}&type=recovery"
    style="background-color: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;"
  >
    Redefinir Senha
  </a>
</p>

<p>Se você não solicitou esta alteração, pode ignorar este email.</p>

<p>Este link expira em 24 horas.</p>

<hr>
<p><small>Vision Marine - Plataforma de Treinamento Marítimo</small></p>
```

### **Confirm Signup Template**
```html
<h2>Confirme seu email - Vision Marine</h2>

<p>Obrigado por se cadastrar na Vision Marine!</p>

<p>Clique no link abaixo para confirmar seu email:</p>

<p>
  <a
    href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup"
    style="background-color: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;"
  >
    Confirmar Email
  </a>
</p>

<p>Bem-vindo à nossa plataforma!</p>

<hr>
<p><small>Vision Marine - Plataforma de Treinamento Marítimo</small></p>
```

## 🚀 **Configuração de Desenvolvimento**

### **Variables de Ambiente (.env.local)**
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Vision Marine API
NEXT_PUBLIC_VISION_MARINE_API_KEY=vm_api_sua_chave_secreta_aqui
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### **Configuração Supabase (Dashboard)**
1. **Authentication > Settings**:
   - Site URL: `http://localhost:3000`
   - Additional Redirect URLs: `http://localhost:3000/auth/callback`

2. **Authentication > URL Configuration**:
   - Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/reset-password`

## ✅ **Fluxo Completo**

### **B2C Registration**
1. Frontend: `supabase.auth.signUp()`
2. Supabase: Envia email de confirmação
3. User: Clica link no email
4. Frontend: Confirma email automaticamente
5. Database: Trigger cria perfil em `usuarios`
6. Frontend: `supabase.auth.signIn()` após confirmação
7. Backend: Valida JWT e retorna perfil completo

### **Password Reset**
1. Frontend: `supabase.auth.resetPasswordForEmail()`
2. Supabase: Envia email de reset
3. User: Clica link no email
4. Frontend: Página de reset com token
5. Frontend: `supabase.auth.updateUser({ password })`
6. Supabase: Senha atualizada

### **B2B User Creation**
1. Admin Frontend → Backend: Cria usuário
2. Backend: `supabaseAdmin.auth.admin.createUser()`
3. Supabase: Envia email de convite
4. User: Clica link no email
5. Frontend: Define senha inicial
6. User: Login normal posteriormente

Este fluxo garante que toda autenticação passa pelo Supabase nativo, com o backend apenas validando e fornecendo dados de negócio.