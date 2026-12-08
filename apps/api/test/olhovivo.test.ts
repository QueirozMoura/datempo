import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApp } from '../src/app.js';
import { ClienteOlhoVivo, ErroOlhoVivo } from '../src/services/olhovivo.js';

const TOKEN = 'token-secreto-de-teste';

type Resposta = { status?: number; corpo: unknown; cookie?: string };

/** fetch falso: entrega as respostas na ordem e registra as chamadas. */
function fetchFalso(respostas: Resposta[]) {
  const chamadas: { url: URL; metodo: string; cookie: string | null }[] = [];
  const fetch = async (entrada: string | URL | Request, init?: RequestInit) => {
    chamadas.push({
      url: new URL(String(entrada)),
      metodo: init?.method ?? 'GET',
      cookie: new Headers(init?.headers).get('cookie'),
    });
    const r = respostas.shift();
    if (!r) throw new Error('chamada inesperada');
    return new Response(JSON.stringify(r.corpo), {
      status: r.status ?? 200,
      headers: r.cookie ? { 'set-cookie': `${r.cookie}; path=/; HttpOnly` } : {},
    });
  };
  return { fetch, chamadas };
}

const login = (cookie: string): Resposta => ({ corpo: true, cookie });
const naoAutorizado: Resposta = { status: 401, corpo: { Message: 'negado' } };
const linhaBruta = { cl: 1273, lc: false, lt: '8000', sl: 1, tl: 10, tp: 'PCA.RAMOS', ts: 'TERMINAL LAPA' };

function criar(respostas: Resposta[]) {
  const falso = fetchFalso(respostas);
  return { ...falso, cliente: new ClienteOlhoVivo({ token: TOKEN, fetch: falso.fetch }) };
}

test('faz login uma vez, envia o cookie e converte as linhas', async () => {
  const { cliente, chamadas } = criar([login('sessao=a'), { corpo: [linhaBruta] }, { corpo: [] }]);

  const linhas = await cliente.buscarLinhas('8000');
  await cliente.buscarLinhas('lapa');

  assert.deepEqual(linhas, [
    {
      codigoLinha: 1273,
      letreiro: '8000-10',
      sentido: 1,
      circular: false,
      terminalPrincipal: 'PCA.RAMOS',
      terminalSecundario: 'TERMINAL LAPA',
    },
  ]);
  assert.equal(chamadas.length, 3);
  assert.equal(chamadas[0]?.metodo, 'POST');
  assert.equal(chamadas[0]?.url.pathname, '/v2.1/Login/Autenticar');
  assert.equal(chamadas[1]?.url.searchParams.get('termosBusca'), '8000');
  assert.equal(chamadas[1]?.cookie, 'sessao=a');
  assert.equal(chamadas[2]?.cookie, 'sessao=a');
});

test('refaz o login e repete a requisição quando recebe 401', async () => {
  const { cliente, chamadas } = criar([login('sessao=a'), naoAutorizado, login('sessao=b'), { corpo: [] }]);

  assert.deepEqual(await cliente.buscarLinhas('8000'), []);
  assert.equal(chamadas.length, 4);
  assert.equal(chamadas[3]?.cookie, 'sessao=b');
});

test('repete só uma vez: segundo 401 vira erro', async () => {
  const { cliente, chamadas } = criar([login('a=1'), naoAutorizado, login('a=2'), naoAutorizado]);

  await assert.rejects(cliente.buscarLinhas('8000'), ErroOlhoVivo);
  assert.equal(chamadas.length, 4);
});

test('requisições simultâneas compartilham o mesmo login', async () => {
  const { cliente, chamadas } = criar([login('a=1'), { corpo: [] }, { corpo: [] }]);

  await Promise.all([cliente.buscarLinhas('1'), cliente.buscarLinhas('2')]);
  assert.equal(chamadas.filter((c) => c.metodo === 'POST').length, 1);
});

test('login recusado gera erro sem o token', async () => {
  const { cliente } = criar([{ corpo: false }]);

  await assert.rejects(cliente.buscarLinhas('8000'), (erro: Error) => {
    assert.ok(erro instanceof ErroOlhoVivo);
    assert.ok(!erro.message.includes(TOKEN));
    return true;
  });
});

test('converte as posições dos ônibus', async () => {
  const bruto = {
    hr: '19:57',
    vs: [{ p: 11433, a: false, ta: '2017-05-07T22:57:02Z', py: -23.54, px: -46.64 }],
  };
  const { cliente } = criar([login('a=1'), { corpo: bruto }]);

  assert.deepEqual(await cliente.posicoesDaLinha(1273), {
    codigoLinha: 1273,
    horarioReferencia: '19:57',
    onibus: [
      {
        prefixo: '11433',
        acessivel: false,
        latitude: -23.54,
        longitude: -46.64,
        atualizadoEm: '2017-05-07T22:57:02Z',
      },
    ],
  });
});

test('converte a previsão e devolve null para parada sem dados', async () => {
  const bruto = {
    hr: '20:20',
    p: {
      cp: 4200953,
      np: 'PARADA TESTE',
      py: -23.67,
      px: -46.75,
      l: [
        {
          c: '675K-10', cl: 198, sl: 1, lt0: 'METRO STA CRUZ', lt1: 'TERM. JD. ANGELA', qv: 1,
          vs: [{ p: '73651', t: '23:22', a: true, ta: '2017-05-07T23:20:06Z', py: -23.6, px: -46.7 }],
        },
      ],
    },
  };
  const { cliente } = criar([login('a=1'), { corpo: bruto }, { corpo: { hr: '20:20', p: null } }]);

  const previsao = await cliente.previsaoDaParada(4200953);
  assert.equal(previsao?.parada.nome, 'PARADA TESTE');
  assert.equal(previsao?.linhas[0]?.destino, 'METRO STA CRUZ');
  assert.equal(previsao?.linhas[0]?.onibus[0]?.horarioPrevisto, '23:22');
  assert.equal(await cliente.previsaoDaParada(1), null);
});

test('rotas respondem erros padronizados', async (t) => {
  const { cliente } = criar([login('a=1'), { corpo: { hr: '20:20', p: null } }, { status: 500, corpo: {} }]);
  const app = buildApp({ olhovivo: cliente });
  t.after(() => app.close());

  const esperar = async (url: string, status: number) => {
    const res = await app.inject(url);
    assert.equal(res.statusCode, status, url);
    assert.equal(typeof res.json().erro, 'string', url);
    assert.ok(!res.body.includes(TOKEN));
  };

  assert.deepEqual((await app.inject('/health')).json(), { ok: true });
  await esperar('/linhas', 400);
  await esperar('/linhas?busca=%20', 400);
  await esperar('/linhas/abc/posicoes', 400);
  await esperar('/nao-existe', 404);
  await esperar('/paradas/1/previsao', 404);
  await esperar('/linhas?busca=1', 502);
});

test('busca paradas pela rota e converte os campos', async (t) => {
  const bruto = {
    cp: 340015329,
    np: 'AFONSO BRAZ B/C1',
    ed: 'R ARMINDA/ R BALTHAZAR DA VEIGA',
    py: -23.592938,
    px: -46.672727,
  };
  const { cliente, chamadas } = criar([login('a=1'), { corpo: [bruto] }]);
  const app = buildApp({ olhovivo: cliente });
  t.after(() => app.close());

  const res = await app.inject('/paradas?busca=%20Afonso%20');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), [
    {
      codigoParada: 340015329,
      nome: 'AFONSO BRAZ B/C1',
      endereco: 'R ARMINDA/ R BALTHAZAR DA VEIGA',
      latitude: -23.592938,
      longitude: -46.672727,
    },
  ]);
  assert.equal(chamadas[1]?.url.pathname, '/v2.1/Parada/Buscar');
  assert.equal(chamadas[1]?.url.searchParams.get('termosBusca'), 'Afonso');
});

test('busca de paradas exige o parâmetro busca', async (t) => {
  const { cliente, chamadas } = criar([]);
  const app = buildApp({ olhovivo: cliente });
  t.after(() => app.close());

  for (const url of ['/paradas', '/paradas?busca=%20']) {
    const res = await app.inject(url);
    assert.equal(res.statusCode, 400, url);
    assert.equal(typeof res.json().erro, 'string', url);
  }
  assert.equal(chamadas.length, 0);
});
