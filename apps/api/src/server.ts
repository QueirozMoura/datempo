import { buildApp } from './app.js';
import { carregarEnv } from './config/env.js';
import { ClienteOlhoVivo } from './services/olhovivo.js';

const env = carregarEnv();
const app = buildApp({
  olhovivo: new ClienteOlhoVivo({ token: env.OLHOVIVO_TOKEN }),
  logger: true,
});

try {
  await app.listen({ port: env.PORT });
} catch (erro) {
  app.log.error(erro);
  process.exit(1);
}
