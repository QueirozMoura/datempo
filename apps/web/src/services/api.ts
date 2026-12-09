import type { Linha, Parada, PosicoesLinha, PrevisaoParada } from '../types/dominio';

const TEMPO_LIMITE_MS = 25_000;
const FORA_DO_AR = 'Não foi possível falar com a API. Confira se ela está rodando.';

export class ErroApi extends Error {
  override name = 'ErroApi';
  readonly status: number | undefined;

  constructor(mensagem: string, status?: number) {
    super(mensagem);
    this.status = status;
  }
}

export function verificarSaude(sinal?: AbortSignal): Promise<{ ok: boolean }> {
  return obter('/health', sinal);
}

export function buscarLinhas(termo: string, sinal?: AbortSignal): Promise<Linha[]> {
  return obter(`/linhas?${new URLSearchParams({ busca: termo })}`, sinal);
}

export function buscarPosicoes(codigoLinha: number, sinal?: AbortSignal): Promise<PosicoesLinha> {
  return obter(`/linhas/${codigoLinha}/posicoes`, sinal);
}

export function buscarParadas(termo: string, sinal?: AbortSignal): Promise<Parada[]> {
  return obter(`/paradas?${new URLSearchParams({ busca: termo })}`, sinal);
}

/** Devolve null quando não há previsão para a parada. */
export async function buscarPrevisao(
  codigoParada: number,
  sinal?: AbortSignal,
): Promise<PrevisaoParada | null> {
  try {
    return await obter<PrevisaoParada>(`/paradas/${codigoParada}/previsao`, sinal);
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null;
    throw erro;
  }
}

async function obter<T>(caminho: string, sinal?: AbortSignal): Promise<T> {
  // AbortController manual em vez de AbortSignal.any, que falta em celulares mais antigos.
  const controle = new AbortController();
  const cancelar = () => controle.abort();
  sinal?.addEventListener('abort', cancelar);
  if (sinal?.aborted) cancelar();
  const relogio = setTimeout(cancelar, TEMPO_LIMITE_MS);

  try {
    const resposta = await fetch(`/api${caminho}`, { signal: controle.signal });
    const corpo: unknown = await resposta.json().catch(() => undefined);
    sinal?.throwIfAborted();

    if (!resposta.ok) {
      const mensagem = (corpo as { erro?: unknown } | undefined)?.erro;
      throw new ErroApi(typeof mensagem === 'string' ? mensagem : FORA_DO_AR, resposta.status);
    }
    if (corpo === undefined) throw new ErroApi('A API devolveu uma resposta inválida.');
    return corpo as T;
  } catch (erro) {
    if (sinal?.aborted || erro instanceof ErroApi) throw erro;
    throw new ErroApi(FORA_DO_AR);
  } finally {
    clearTimeout(relogio);
    sinal?.removeEventListener('abort', cancelar);
  }
}
