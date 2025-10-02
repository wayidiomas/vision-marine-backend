import fastify from 'fastify';
import { config } from '@/config/environment';
import { logger } from '@/utils/logger';
import { registerPlugins } from '@/plugins';
import { registerRoutes } from '@/routes';
import { errorHandler } from '@/middleware/errorHandler';

const server = fastify({
  logger: logger,
  requestIdLogLabel: 'reqId',
  requestIdHeader: 'x-request-id',
  genReqId: () => crypto.randomUUID(),
});

async function buildApp(): Promise<typeof server> {
  try {
    // Register error handler
    server.setErrorHandler(errorHandler);

    // Register plugins
    await registerPlugins(server);

    // Register routes
    await registerRoutes(server);

    // Health check route
    server.get('/health', async () => {
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0',
        environment: config.NODE_ENV,
      };
    });

    // Ready check for Docker/K8s
    server.get('/ready', async () => {
      // Add any readiness checks here (DB connection, external services, etc.)
      return {
        status: 'ready',
        timestamp: new Date().toISOString(),
      };
    });

    return server;
  } catch (error) {
    server.log.error(error);
    process.exit(1);
  }
}

async function start(): Promise<void> {
  try {
    const app = await buildApp();

    await app.listen({
      port: config.PORT,
      host: config.HOST,
    });

    app.log.info(`🚀 Server running at http://${config.HOST}:${config.PORT}`);
    app.log.info(`📊 Health check available at http://${config.HOST}:${config.PORT}/health`);
    app.log.info(`📖 API docs available at http://${config.HOST}:${config.PORT}/docs`);
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
const gracefulShutdown = async (signal: string): Promise<void> => {
  server.log.info(`Received ${signal}. Starting graceful shutdown...`);

  try {
    await server.close();
    server.log.info('Server closed successfully');
    process.exit(0);
  } catch (error) {
    server.log.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server only if this file is run directly
if (require.main === module) {
  start();
}

export { buildApp, server };
export default server;