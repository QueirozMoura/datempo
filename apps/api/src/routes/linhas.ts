import type { FastifyInstance } from 'fastify';
import type { ClienteOlhoVivo } from '../services/olhovivo.js';

export async function rotasLinhas(app: FastifyInstance, { olhovivo }: { olhovivo: ClienteOlhoVivo }) {
  app.get<{ Querystring: { busca: string } }>(
    '/linhas',
    {
      schema: {
        querystring: {
          type: 'object',
          required: ['busca'],
          properties: { busca: { type: 'string', pattern: '\\S' } },
        },
      },
    },
    async (request) => olhovivo.buscarLinhas(request.query.busca.trim()),
  );

  app.get<{ Params: { codigoLinha: number } }>(
    '/linhas/:codigoLinha/posicoes',
    {
      schema: {
        params: {
          type: 'object',
          properties: { codigoLinha: { type: 'integer', minimum: 1 } },
        },
      },
    },
    async (request) => olhovivo.posicoesDaLinha(request.params.codigoLinha),
  );
}
