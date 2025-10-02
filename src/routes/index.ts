import { FastifyInstance } from 'fastify';
import { authRoutes } from './auth';
import { empresasRoutes } from './empresas';
// Import other route modules here as they are created
// Note: Course data is accessed directly from frontend to Supabase for better performance

export async function registerRoutes(server: FastifyInstance): Promise<void> {
  // API prefix
  await server.register(async function (fastify) {
    // Register all route modules under /api/v1 prefix
    await fastify.register(authRoutes, { prefix: '/auth' });
    await fastify.register(empresasRoutes, { prefix: '/' });
    // Add more complex business logic routes here:
    // await fastify.register(enrollmentRoutes, { prefix: '/enrollments' });
    // await fastify.register(paymentRoutes, { prefix: '/payments' });
    // await fastify.register(certificateRoutes, { prefix: '/certificates' });
  }, { prefix: '/api/v1' });

  // Root route
  server.get('/', async () => {
    return {
      message: 'Vision Marine API',
      version: '1.0.0',
      documentation: '/docs',
      health: '/health',
    };
  });
}