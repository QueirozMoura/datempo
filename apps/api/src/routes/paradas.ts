import type { FastifyInstance } from 'fastify';
import type { ClienteOlhoVivo } from '../services/olhovivo.js';

export async function rotasParadas(app: FastifyInstance, { olhovivo }: { olhovivo: ClienteOlhoVivo }) {
  app.get<{ Querystring: { busca: string } }>(
    '/paradas',
    {
      schema: {
        querystring: {
          type: 'object',
          required: ['busca'],
          properties: { busca: { type: 'string', pattern: '\\S' } },
        },
      },
    },
    async (request) => olhovivo.buscarParadas(request.query.busca.trim()),
  );

  app.get<{ Params: { codigoParada: number } }>(
    '/paradas/:codigoParada/previsao',
    {
      schema: {
        params: {
          type: 'object',
          properties: { codigoParada: { type: 'integer', minimum: 1 } },
        },
      },
    },
    async (request, reply) => {
      const previsao = await olhovivo.previsaoDaParada(request.params.codigoParada);
      if (!previsao) {
        return reply.code(404).send({ erro: 'Nenhuma previsão encontrada para essa parada.' });
      }
      return previsao;
    },
  );
}
