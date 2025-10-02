import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { supabaseClient, supabaseAdmin } from '@/config/database';

// Extend Fastify instance types
declare module 'fastify' {
  interface FastifyInstance {
    supabase: typeof supabaseClient;
    supabaseAdmin: typeof supabaseAdmin;
  }
}

/**
 * Supabase plugin that adds Supabase clients to the Fastify instance
 */
async function supabasePlugin(fastify: FastifyInstance) {
  // Add Supabase clients to the Fastify instance
  fastify.decorate('supabase', supabaseClient);
  fastify.decorate('supabaseAdmin', supabaseAdmin);

  // Test connection on startup
  fastify.addHook('onReady', async () => {
    try {
      const { data, error } = await supabaseClient
        .from('usuarios')
        .select('count')
        .limit(1);

      if (error) {
        throw error;
      }

      fastify.log.info('✅ Supabase connection established successfully');
    } catch (error) {
      fastify.log.error('❌ Failed to connect to Supabase:', error);
      throw error;
    }
  });
}

export default fp(supabasePlugin, {
  name: 'supabase',
});