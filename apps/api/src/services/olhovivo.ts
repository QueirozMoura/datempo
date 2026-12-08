import type { Linha, Onibus, Parada, PosicoesLinha, PrevisaoParada } from '../types/dominio.js';
import type {
  LinhaBruta,
  OnibusBruto,
  ParadaBruta,
  PosicaoLinhaBruta,
  PrevisaoParadaBruta,
} from '../types/olhovivo.js';

const URL_BASE = 'https://api.olhovivo.sptrans.com.br/v2.1';

/** Falha na comunicação com a Olho Vivo. A mensagem nunca contém o token. */
export class ErroOlhoVivo extends Error {
  override name = 'ErroOlhoVivo';
}

interface Opcoes {
  token: string;
  urlBase?: string;
  fetch?: typeof fetch;
  tempoLimiteMs?: number;
}

export class ClienteOlhoVivo {
  readonly #token: string;
  readonly #urlBase: string;
  readonly #fetch: typeof fetch;
  readonly #tempoLimiteMs: number;
  #cookie: string | null = null;
  #loginEmAndamento: Promise<string> | null = null;

  constructor(opcoes: Opcoes) {
    this.#token = opcoes.token;
    this.#urlBase = opcoes.urlBase ?? URL_BASE;
    this.#fetch = opcoes.fetch ?? fetch;
    this.#tempoLimiteMs = opcoes.tempoLimiteMs ?? 10_000;
  }

  async buscarLinhas(termo: string): Promise<Linha[]> {
    const linhas = await this.#obter<LinhaBruta[]>('/Linha/Buscar', { termosBusca: termo });
    return linhas.map(converterLinha);
  }

  async buscarParadas(termo: string): Promise<Parada[]> {
    const paradas = await this.#obter<ParadaBruta[]>('/Parada/Buscar', { termosBusca: termo });
    return paradas.map(converterParada);
  }

  async posicoesDaLinha(codigoLinha: number): Promise<PosicoesLinha> {
    const dados = await this.#obter<PosicaoLinhaBruta>('/Posicao/Linha', {
      codigoLinha: String(codigoLinha),
    });
    return {
      codigoLinha,
      horarioReferencia: dados.hr,
      onibus: (dados.vs ?? []).map(converterOnibus),
    };
  }

  /** Devolve null quando a API não tem dados para a parada. */
  async previsaoDaParada(codigoParada: number): Promise<PrevisaoParada | null> {
    const { hr, p } = await this.#obter<PrevisaoParadaBruta>('/Previsao/Parada', {
      codigoParada: String(codigoParada),
    });
    if (!p) return null;

    return {
      horarioReferencia: hr,
      parada: { codigoParada: p.cp, nome: p.np, latitude: p.py, longitude: p.px },
      linhas: p.l.map((linha) => ({
        codigoLinha: linha.cl,
        letreiro: linha.c,
        sentido: linha.sl,
        destino: linha.lt0,
        origem: linha.lt1,
        quantidadeOnibus: linha.qv,
        onibus: linha.vs.map((o) => ({ ...converterOnibus(o), horarioPrevisto: o.t })),
      })),
    };
  }

  async #obter<T>(caminho: string, parametros: Record<string, string>): Promise<T> {
    const cookie = this.#cookie ?? (await this.#login());
    let resposta = await this.#chamar(caminho, parametros, { headers: { cookie } });

    if (resposta.status === 401) {
      // Se outra requisição já renovou a sessão, aproveita o cookie novo.
      if (this.#cookie === cookie) this.#cookie = null;
      const novoCookie = this.#cookie ?? (await this.#login());
      resposta = await this.#chamar(caminho, parametros, { headers: { cookie: novoCookie } });
    }

    if (!resposta.ok) {
      throw new ErroOlhoVivo(`A Olho Vivo respondeu com status ${resposta.status}.`);
    }
    return this.#lerJson<T>(resposta);
  }

  /** Requisições simultâneas compartilham o mesmo login. */
  #login(): Promise<string> {
    this.#loginEmAndamento ??= this.#autenticar().finally(() => {
      this.#loginEmAndamento = null;
    });
    return this.#loginEmAndamento;
  }

  async #autenticar(): Promise<string> {
    const resposta = await this.#chamar(
      '/Login/Autenticar',
      { token: this.#token },
      { method: 'POST' },
    );
    if (!resposta.ok || (await this.#lerJson<boolean>(resposta)) !== true) {
      throw new ErroOlhoVivo('Falha na autenticação com a Olho Vivo. Verifique o OLHOVIVO_TOKEN.');
    }

    const cookie = resposta.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    if (!cookie) throw new ErroOlhoVivo('A Olho Vivo não devolveu o cookie de sessão.');

    this.#cookie = cookie;
    return cookie;
  }

  async #chamar(
    caminho: string,
    parametros: Record<string, string>,
    init: RequestInit,
  ): Promise<Response> {
    const url = `${this.#urlBase}${caminho}?${new URLSearchParams(parametros)}`;
    try {
      return await this.#fetch(url, { ...init, signal: AbortSignal.timeout(this.#tempoLimiteMs) });
    } catch {
      // O erro original é descartado de propósito: a URL do login contém o token.
      throw new ErroOlhoVivo('Não foi possível conectar à Olho Vivo.');
    }
  }

  async #lerJson<T>(resposta: Response): Promise<T> {
    try {
      return (await resposta.json()) as T;
    } catch {
      throw new ErroOlhoVivo('A Olho Vivo devolveu uma resposta inválida.');
    }
  }
}

function converterLinha(l: LinhaBruta): Linha {
  return {
    codigoLinha: l.cl,
    letreiro: `${l.lt}-${l.tl}`,
    sentido: l.sl,
    circular: l.lc,
    terminalPrincipal: l.tp,
    terminalSecundario: l.ts,
  };
}

function converterParada(p: ParadaBruta): Parada {
  return {
    codigoParada: p.cp,
    nome: p.np,
    endereco: p.ed,
    latitude: p.py,
    longitude: p.px,
  };
}

function converterOnibus(o: OnibusBruto): Onibus {
  return {
    prefixo: String(o.p),
    acessivel: o.a,
    latitude: o.py,
    longitude: o.px,
    atualizadoEm: o.ta,
  };
}
