import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import { rotasHealth } from './routes/health.js';
import { rotasLinhas } from './routes/linhas.js';
import { rotasParadas } from './routes/paradas.js';
import { ClienteOlhoVivo, ErroOlhoVivo } from './services/olhovivo.js';

interface Opcoes {
  olhovivo: ClienteOlhoVivo;
  logger?: FastifyServerOptions['logger'];
}

export function buildApp({ olhovivo, logger = false }: Opcoes) {
  const app = Fastify({ logger });

  app.setErrorHandler<FastifyError>((erro, request, reply) => {
    if (erro.validation) {
      const campo =
        erro.validation[0]?.params.missingProperty ??
        erro.validation[0]?.instancePath.replace('/', '');
      return reply.code(400).send({ erro: `Parâmetro ausente ou inválido: ${campo}.` });
    }
    if (erro instanceof ErroOlhoVivo) {
      request.log.error(erro.message);
      return reply.code(502).send({ erro: erro.message });
    }
    if (erro.statusCode && erro.statusCode < 500) {
      return reply.code(erro.statusCode).send({ erro: 'Requisição inválida.' });
    }
    request.log.error(erro);
    return reply.code(500).send({ erro: 'Erro interno no servidor.' });
  });

  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ erro: 'Rota não encontrada.' }));

  app.register(rotasHealth);
  app.register(rotasLinhas, { olhovivo });
  app.register(rotasParadas, { olhovivo });

  return app;
}
