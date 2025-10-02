# 📧 Edge Function: send-email

## 🎯 **Função Criada com Sucesso**

A Edge Function `send-email` foi implantada no Supabase e está pronta para uso!

**Function ID**: `5d2ed5b0-2401-4968-a5df-79d3cb59e65d`
**Status**: `ACTIVE`
**Endpoint**: `https://your-project.supabase.co/functions/v1/send-email`

## 🔧 **Configuração Necessária**

### **Variáveis de Ambiente no Supabase:**

```bash
# No painel do Supabase (Settings > Edge Functions > Environment Variables)
SENDGRID_API_KEY=SG.seu-api-key-sendgrid-aqui
SENDGRID_FROM_EMAIL=noreply@vision-marine.com
SENDGRID_FROM_NAME=Vision Marine
```

### **Variáveis Automáticas (já configuradas):**
- `SUPABASE_URL` - URL do projeto
- `SUPABASE_SERVICE_ROLE_KEY` - Chave de serviço

## 📋 **Interface da API**

### **Request:**
```typescript
POST https://your-project.supabase.co/functions/v1/send-email

Headers:
{
  "Content-Type": "application/json",
  "Authorization": "Bearer your-supabase-anon-key"
}

Body:
{
  "template_tipo": "onboarding_welcome",
  "recipient_email": "joao@example.com",
  "recipient_name": "João Silva", // opcional
  "variables": {
    "nome_usuario": "João Silva",
    "tipo_servico": "Treinamento Marítimo",
    "data_inicio_servico": "2025-10-15",
    "prazo_dias": "15"
  },
  "language": "pt-BR" // opcional, default: pt-BR
}
```

### **Response Success (200):**
```json
{
  "success": true,
  "message": "Email sent successfully",
  "template_used": "Email de Boas-vindas - Onboarding",
  "message_id": "sendgrid-message-id"
}
```

### **Response Error (400/404/500):**
```json
{
  "error": "Missing required variables",
  "missing_variables": ["nome_usuario"]
}
```

## 🚀 **Como Usar no Bubble.io**

### **1. Configurar API Connector:**
```javascript
// Bubble.io API Connector
{
  "base_url": "https://your-project.supabase.co/functions/v1",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer your-supabase-anon-key"
  }
}
```

### **2. Workflow de Envio:**
```javascript
// Bubble.io Workflow Action
API Call: POST /send-email
Body:
{
  "template_tipo": "onboarding_welcome",
  "recipient_email": "[User's email]",
  "recipient_name": "[User's name]",
  "variables": {
    "nome_usuario": "[User's name]",
    "tipo_servico": "Treinamento Marítimo",
    "data_inicio_servico": "[Course start date]",
    "prazo_dias": "15"
  }
}
```

### **3. Trigger de Cadastro:**
```javascript
// Após supabase.auth.signUp() bem-sucedido
await fetch('https://your-project.supabase.co/functions/v1/send-email', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${supabaseAnonKey}`
  },
  body: JSON.stringify({
    template_tipo: 'onboarding_welcome',
    recipient_email: newUser.email,
    recipient_name: newUser.nome,
    variables: {
      nome_usuario: newUser.nome,
      tipo_servico: 'Treinamento Marítimo',
      data_inicio_servico: courseStartDate,
      prazo_dias: '15'
    }
  })
});
```

## 🔍 **Funcionalidades Implementadas**

### **✅ Template Processing:**
- ✅ Busca template por `tipo` no banco
- ✅ Valida variáveis obrigatórias
- ✅ Processa todas as `{{variavel}}` no HTML e subject
- ✅ Suporte a multiple idiomas

### **✅ SendGrid Integration:**
- ✅ Envio via SendGrid API
- ✅ HTML + text alternativo
- ✅ Personalização do remetente
- ✅ Message ID tracking

### **✅ Security & Logging:**
- ✅ CORS configurado
- ✅ Validação de parâmetros
- ✅ Log de todas as tentativas no `audit_log`
- ✅ Error handling robusto

### **✅ Error Handling:**
- ✅ Template não encontrado (404)
- ✅ Variáveis obrigatórias faltando (400)
- ✅ Erro do SendGrid (500)
- ✅ Logs detalhados para debugging

## 📊 **Monitoramento**

### **Logs no Supabase:**
Todos os envios são registrados na tabela `audit_log`:
```sql
SELECT
  action,
  success,
  new_values->'recipient_email' as email,
  new_values->'template_tipo' as template,
  error_message,
  timestamp
FROM audit_log
WHERE action = 'email_sent'
ORDER BY timestamp DESC;
```

### **Métricas Disponíveis:**
- ✅ Emails enviados com sucesso
- ✅ Emails falharam (com motivo)
- ✅ Templates mais utilizados
- ✅ Message IDs do SendGrid para tracking

## 🛠️ **Próximos Passos**

1. **Configure as variáveis no Supabase:**
   - `SENDGRID_API_KEY`
   - `SENDGRID_FROM_EMAIL`
   - `SENDGRID_FROM_NAME`

2. **Teste a função:**
   - Use o exemplo de request acima
   - Verifique os logs no `audit_log`

3. **Integre no Bubble.io:**
   - Configure API Connector
   - Crie workflows para diferentes eventos
   - Teste o fluxo completo

**Edge Function pronta para produção!** 🚀📧