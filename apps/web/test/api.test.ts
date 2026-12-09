import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  buscarLinhas,
  buscarParadas,
  buscarPosicoes,
  buscarPrevisao,
  verificarSaude,
} from '../src/services/api';

const fetchOriginal = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = fetchOriginal;
});

function simular(resposta: () => Response | Promise<Response>) {
  const urls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    urls.push(url);
    return resposta();
  }) as typeof fetch;
  return urls;
}

const FORA_DO_AR = 'Não foi possível falar com a API. Confira se ela está rodando.';

test('chama as rotas pelo proxy /api, com o termo codificado', async () => {
  const urls = simular(() => Response.json([]));
  await buscarLinhas('term. lapa & cia');
  await buscarPosicoes(1273);
  await buscarParadas('paulista');
  await buscarPrevisao(260015039);
  await verificarSaude();
  assert.deepEqual(urls, [
    '/api/linhas?busca=term.+lapa+%26+cia',
    '/api/linhas/1273/posicoes',
    '/api/paradas?busca=paulista',
    '/api/paradas/260015039/previsao',
    '/api/health',
  ]);
});

test('repassa a mensagem de erro da API', async () => {
  simular(() => Response.json({ erro: 'Falha na autenticação.' }, { status: 502 }));
  await assert.rejects(buscarPosicoes(1), { name: 'ErroApi', message: 'Falha na autenticação.' });
});

test('proxy sem JSON (API desligada) vira mensagem clara', async () => {
  simular(() => new Response('', { status: 500 }));
  await assert.rejects(buscarLinhas('8000'), { name: 'ErroApi', message: FORA_DO_AR });
});

test('falha de rede vira mensagem clara', async () => {
  simular(() => Promise.reject(new TypeError('Failed to fetch')));
  await assert.rejects(buscarLinhas('8000'), { name: 'ErroApi', message: FORA_DO_AR });
});

test('resposta 200 que não é JSON é recusada', async () => {
  simular(() => new Response('<html>', { status: 200 }));
  await assert.rejects(buscarLinhas('8000'), { name: 'ErroApi', message: 'A API devolveu uma resposta inválida.' });
});

test('cancelamento por quem chamou não vira erro de API', async () => {
  const controle = new AbortController();
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    controle.abort();
    init.signal!.throwIfAborted();
    return Response.json([]);
  }) as typeof fetch;
  await assert.rejects(buscarLinhas('8000', controle.signal), { name: 'AbortError' });
});

test('previsão 404 devolve null', async () => {
  simular(() => Response.json({ erro: 'Nenhuma previsão.' }, { status: 404 }));
  assert.equal(await buscarPrevisao(1), null);
});
