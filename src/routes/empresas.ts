import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticateRequest } from '@/middleware/apiAuth';
import { Permissions, requireSuperAdmin, requireCompanyAdmin } from '@/middleware/permissions';
import { businessService } from '@/services/businessService';

// Schema for creating a new empresa
const createEmpresaSchema = z.object({
  razao_social: z.string().min(1, 'Razão social é obrigatória'),
  nome_fantasia: z.string().optional(),
  cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ deve estar no formato XX.XXX.XXX/XXXX-XX'),
  admin_email: z.string().email('Email do administrador deve ser válido'),
  admin_nome: z.string().min(2, 'Nome do administrador é obrigatório'),
  admin_telefone: z.string().optional(),
  plano: z.enum(['basico', 'premium', 'enterprise']).optional(),
  setor_atuacao: z.string().optional(),
});

export async function empresasRoutes(fastify: FastifyInstance) {
  // Hook to require authentication for all routes
  fastify.addHook('preHandler', authenticateRequest);

  /**
   * Create new empresa with admin (Super Admin only)
   */
  fastify.post('/empresas', {
    preHandler: [requireSuperAdmin()],
    schema: {
      body: createEmpresaSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'object' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const data = request.body as z.infer<typeof createEmpresaSchema>;

    try {
      const result = await businessService.createEmpresaWithAdmin({
        p_razao_social: data.razao_social,
        p_nome_fantasia: data.nome_fantasia || data.razao_social,
        p_cnpj: data.cnpj,
        p_admin_email: data.admin_email,
        p_admin_nome: data.admin_nome,
        p_admin_telefone: data.admin_telefone,
        p_plano: data.plano || 'basico',
        p_setor_atuacao: data.setor_atuacao,
      });

      return {
        success: true,
        data: result,
        message: 'Empresa criada com sucesso',
      };
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: 'Erro ao criar empresa',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * List empresas (requires permission to read empresas)
   */
  fastify.get('/empresas', {
    preHandler: [Permissions.COMPANIES_READ],
  }, async (request, reply) => {
    try {
      // This would use RLS automatically - users only see empresas they have access to
      const { data, error } = await fastify.supabase
        .from('empresas')
        .select(`
          *,
          usuarios!responsavel_id (
            nome,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: 'Erro ao listar empresas',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Get empresa details (requires permission to read empresas)
   */
  fastify.get('/empresas/:id', {
    preHandler: [Permissions.COMPANIES_READ],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
        required: ['id'],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const { data, error } = await fastify.supabase
        .from('empresas')
        .select(`
          *,
          usuarios!responsavel_id (
            nome,
            email,
            telefone
          )
        `)
        .eq('id', id)
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        reply.code(404).send({
          success: false,
          message: 'Empresa não encontrada',
        });
        return;
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: 'Erro ao buscar empresa',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Update empresa (requires permission to update empresas)
   */
  fastify.put('/empresas/:id', {
    preHandler: [Permissions.COMPANIES_UPDATE],
    schema: {
      params: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
        required: ['id'],
      },
      body: {
        type: 'object',
        properties: {
          razao_social: { type: 'string' },
          nome_fantasia: { type: 'string' },
          email_corporativo: { type: 'string', format: 'email' },
          telefone: { type: 'string' },
          setor_atuacao: { type: 'string' },
          numero_funcionarios: { type: 'number' },
          plano: { type: 'string', enum: ['basico', 'premium', 'enterprise'] },
        },
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const updateData = request.body as any;

    try {
      const { data, error } = await fastify.supabase
        .from('empresas')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return {
        success: true,
        data,
        message: 'Empresa atualizada com sucesso',
      };
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: 'Erro ao atualizar empresa',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });
}