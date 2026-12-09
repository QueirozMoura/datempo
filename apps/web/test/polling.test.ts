import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { iniciarPolling } from '../src/services/polling';

/** Deixa as promessas pendentes terminarem (setImmediate não é simulado). */
const assentar = () => new Promise((resolver) => setImmediate(resolver));

function montar(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pendentes: { ok(v: number): void; falha(e: Error): void; sinal: AbortSignal }[] = [];
  const recebidos: unknown[] = [];
  const estado = { visivel: true };
  const polling = iniciarPolling<number>({
    buscar: (sinal) =>
      new Promise((ok, falha) => {
        pendentes.push({ ok, falha, sinal });
      }),
    aoSucesso: (v) => recebidos.push(v),
    aoErro: (e) => recebidos.push((e as Error).message),
    intervaloMs: 15_000,
    visivel: () => estado.visivel,
  });
  const avancar = async (ms: number) => {
    t.mock.timers.tick(ms);
    await assentar();
  };
  return { pendentes, recebidos, estado, polling, avancar };
}

test('busca na hora e repete 15 s depois da resposta', async (t) => {
  const { pendentes, recebidos, avancar } = montar(t);
  assert.equal(pendentes.length, 1);
  pendentes[0]!.ok(1);
  await assentar();
  await avancar(14_999);
  assert.equal(pendentes.length, 1);
  await avancar(1);
  assert.equal(pendentes.length, 2);
  assert.deepEqual(recebidos, [1]);
});

test('não abre outra busca enquanto a anterior não termina', async (t) => {
  const { pendentes, polling, avancar } = montar(t);
  await avancar(60_000);
  polling.mudouVisibilidade();
  assert.equal(pendentes.length, 1);
});

test('erro é avisado e a atualização continua', async (t) => {
  const { pendentes, recebidos, avancar } = montar(t);
  pendentes[0]!.falha(new Error('fora do ar'));
  await assentar();
  await avancar(15_000);
  assert.deepEqual(recebidos, ['fora do ar']);
  assert.equal(pendentes.length, 2);
});

test('pausa com a aba escondida e busca ao voltar', async (t) => {
  const { pendentes, estado, polling, avancar } = montar(t);
  pendentes[0]!.ok(1);
  await assentar();
  estado.visivel = false;
  polling.mudouVisibilidade();
  await avancar(60_000);
  assert.equal(pendentes.length, 1);
  estado.visivel = true;
  polling.mudouVisibilidade();
  assert.equal(pendentes.length, 2);
});

test('parar cancela a busca e ignora a resposta atrasada', async (t) => {
  const { pendentes, recebidos, polling, avancar } = montar(t);
  polling.parar();
  assert.equal(pendentes[0]!.sinal.aborted, true);
  pendentes[0]!.ok(99);
  await assentar();
  await avancar(60_000);
  assert.deepEqual(recebidos, []);
  assert.equal(pendentes.length, 1);
});
