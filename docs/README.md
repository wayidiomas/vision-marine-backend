# 🚢 Vision Marine Backend API

> Backend API for Vision Marine platform built with Fastify, TypeScript, and Supabase

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4.24-green.svg)](https://fastify.io/)
[![Supabase](https://img.shields.io/badge/Supabase-Ready-green.svg)](https://supabase.com/)

## 📋 Table of Contents

- [Architecture](#-architecture)
- [Features](#-features)
- [Quick Start](#-quick-start)
- [API Documentation](#-api-documentation)
- [Environment Variables](#-environment-variables)
- [Database Schema](#-database-schema)
- [Documentation](#-documentation)

## 🏗️ Architecture

### **Optimized Architecture: Direct Access + Complex Processing**

```
Landing Page (Next.js)
    ↓ Direct Access (RLS)
Supabase (Views + RPC Functions)

    AND

Complex Business Logic
    ↓ Dual Authentication
Fastify API (Backend)
    ↓ Service Role
Supabase (Secure Operations)

    AND

Email Processing
    ↓ SendGrid Integration
Edge Functions (Supabase)
```

### **Performance-First Approach**
- **🎯 Direct Supabase Access**: Views and simple data fetching bypasses backend for reduced latency
- **🚀 RPC Functions**: Complex searches and filters executed at database level
- **⚡ Edge Functions**: Email processing with SendGrid integration
- **🔄 Backend**: Reserved for complex business logic, payments, enrollments

### **Dual Authentication System**
1. **🔑 API Key** (`vision-marine-api-key`) - Validates application
2. **👤 JWT Token** (`supabase-key-user`) - Identifies specific user

## ✨ Features

- **🚀 High Performance**: Built with Fastify for maximum speed
- **🔒 Dual Authentication**: API Key + JWT for maximum security
- **🎯 Frontend-First Auth**: Native Supabase authentication
- **📊 Direct Views**: Bubble.io → Supabase with RLS
- **🛡️ Row Level Security**: Automatic data filtering
- **📖 Business Logic API**: Complex operations via Fastify
- **🔄 Real-time Sync**: auth.users ↔ public.usuarios
- **🧪 Multi-tenant**: B2B company management

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Fastify 4.24+
- **Language**: TypeScript 5.3+
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth + Custom API Key
- **Frontend**: Bubble.io (recommended)
- **Validation**: Zod
- **Security**: RLS + JWT + API Key

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Supabase project
- Environment variables configured

### Installation

1. **Clone and install**
   ```bash
   git clone https://github.com/wayidiomas/Vision-Marine.git
   cd Vision-Marine/vision-marine-backend
   npm install
   ```

2. **Environment setup**
   ```bash
   cp .env.example .env
   # Configure your environment variables
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## 📖 API Documentation

### **Authentication Headers**

#### **Public Endpoints (API Key only)**
```http
vision-marine-api-key: your-api-key
```

#### **Authenticated Endpoints (Dual Auth)**
```http
vision-marine-api-key: your-api-key
supabase-key-user: jwt-token-from-supabase
```

### **Available Endpoints**

| Endpoint | Method | Auth Type | Description |
|----------|--------|-----------|-------------|
| `/health` | GET | None | Health check |
| `/ready` | GET | None | Readiness check |
| `/docs` | GET | None | Swagger documentation |

### **Authentication Endpoints**

| Endpoint | Method | Auth Type | Description |
|----------|--------|-----------|-------------|
| `/api/v1/auth/reset-password` | POST | API Key | Send password reset email |
| `/api/v1/auth/profile` | GET | Dual Auth | Get user business profile |
| `/api/v1/auth/users` | POST | Dual Auth | Invite new user (Admin) |
| `/api/v1/auth/resend-invitation` | POST | Dual Auth | Resend user invitation |
| `/api/v1/auth/check` | GET | Dual Auth | Authentication health check |

### **Business Endpoints**

| Endpoint | Method | Auth Type | Description |
|----------|--------|-----------|-------------|
| `/api/v1/empresas` | GET | Dual Auth | List companies |
| `/api/v1/empresas` | POST | Dual Auth | Create company (Super Admin) |
| `/api/v1/empresas/:id` | GET | Dual Auth | Get company details |
| `/api/v1/empresas/:id` | PUT | Dual Auth | Update company |

### **Example API Calls**

#### **Reset Password (Public)**
```bash
curl -X POST http://localhost:3000/api/v1/auth/reset-password \
  -H "vision-marine-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

#### **Get User Profile (Authenticated)**
```bash
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "vision-marine-api-key: your-api-key" \
  -H "supabase-key-user: jwt-token-here"
```

#### **Create Company (Admin)**
```bash
curl -X POST http://localhost:3000/api/v1/empresas \
  -H "vision-marine-api-key: your-api-key" \
  -H "supabase-key-user: admin-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{
    "razao_social": "Nova Empresa",
    "cnpj": "12.345.678/0001-90",
    "admin_email": "admin@empresa.com",
    "admin_nome": "João Admin"
  }'
```

## 🔐 Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment | No | `development` |
| `PORT` | Server port | No | `3000` |
| `SUPABASE_URL` | Supabase project URL | Yes | `https://xxx.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase anon key | Yes | `eyJhbGciOiJIUzI1...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service key | Yes | `eyJhbGciOiJIUzI1...` |
| `VISION_MARINE_API_KEY` | API validation key | Yes | `vm_api_sua_chave` |
| `FRONTEND_URL` | Frontend URL for redirects | Yes | `http://localhost:3000` |

## 🗄️ Database Schema

### **Main Tables**
- **`usuarios`** - User profiles (extends auth.users)
- **`empresas`** - Company/organization management
- **`roles`** - Permission roles and access levels
- **`permissions`** - Granular permission system
- **`email_templates`** - Dynamic email templates with variables
- **`audit_log`** - Security audit trail
- **`user_sessions_extended`** - Extended session tracking
- **`login_attempts`** - Login monitoring and security

### **Key Features**
- **RLS Enabled**: All tables have Row Level Security
- **Auto-sync**: auth.users ↔ public.usuarios via triggers
- **Multi-tenant**: Company-based data isolation
- **Granular Permissions**: Resource + Action + Scope based
- **Audit Trail**: Complete action logging

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| `DUAL_AUTH_SUMMARY.md` | **👈 START HERE** - Complete implementation guide |
| `API_AUTHENTICATION.md` | Detailed authentication flow |
| `AUTH_FLOW.md` | Frontend-first authentication patterns |
| `FRONTEND_AUTH_EXAMPLES.md` | Bubble.io integration examples |
| `CODE_REVIEW_REPORT.md` | Architecture validation report |
| `SUPABASE_INTEGRATION.md` | Database integration details |

## 🎯 Integration Guide

### **For Bubble.io Developers**
1. Read `DUAL_AUTH_SUMMARY.md` for complete setup
2. Configure API Connector with dual headers
3. Use Supabase direct for views/reads
4. Use Fastify API for business operations

### **Frontend Integration Flow**
```
1. Bubble.io → supabase.auth.signIn() → JWT
2. API Calls → Headers: API Key + JWT
3. Direct Views → Supabase with RLS
4. Business Logic → Fastify API
```

## 🆘 Support

- 📖 **Start Here**: [DUAL_AUTH_SUMMARY.md](./DUAL_AUTH_SUMMARY.md)
- 🔧 **Implementation**: [API_AUTHENTICATION.md](./API_AUTHENTICATION.md)
- 💡 **Examples**: [FRONTEND_AUTH_EXAMPLES.md](./FRONTEND_AUTH_EXAMPLES.md)

---

**Ready for Bubble.io integration!** 🚀