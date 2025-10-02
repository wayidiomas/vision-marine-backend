# Vision Marine Backend

Backend API para a plataforma Vision Marine.

## Documentação

Toda a documentação está disponível no diretório [`docs/`](./docs/):

- [README Principal](./docs/README.md) - Configuração e desenvolvimento
- [Integração Supabase](./docs/SUPABASE_INTEGRATION.md) - Guia completo de autenticação e RLS

## Início Rápido

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env

# Executar em desenvolvimento
npm run dev
```

## Scripts Disponíveis

- `npm run dev` - Desenvolvimento com hot reload
- `npm run build` - Build para produção
- `npm run start` - Executar versão de produção
- `npm run test` - Executar testes
- `npm run lint` - Verificar código com ESLint
- `npm run typecheck` - Verificar tipos TypeScript

Para mais detalhes, consulte a [documentação completa](./docs/).