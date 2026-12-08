import type { FastifyInstance } from 'fastify';

export async function rotasHealth(app: FastifyInstance) {
  app.get('/health', async () => ({ ok: true }));
}
