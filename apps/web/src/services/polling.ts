interface Opcoes<T> {
  buscar(sinal: AbortSignal): Promise<T>;
  aoSucesso(valor: T): void;
  aoErro(erro: unknown): void;
  intervaloMs: number;
  visivel(): boolean;
}

/**
 * Busca na hora e repete `intervaloMs` depois de cada resposta, então nunca há duas buscas
 * em paralelo. Não agenda nada com a aba escondida.
 */
export function iniciarPolling<T>({ buscar, aoSucesso, aoErro, intervaloMs, visivel }: Opcoes<T>) {
  const controle = new AbortController();
  let relogio: ReturnType<typeof setTimeout> | undefined;
  let buscando = false;

  async function executar() {
    clearTimeout(relogio);
    if (buscando || controle.signal.aborted) return;
    buscando = true;
    try {
      const valor = await buscar(controle.signal);
      if (!controle.signal.aborted) aoSucesso(valor);
    } catch (erro) {
      if (!controle.signal.aborted) aoErro(erro);
    } finally {
      buscando = false;
    }
    if (!controle.signal.aborted && visivel()) relogio = setTimeout(executar, intervaloMs);
  }

  void executar();

  return {
    parar() {
      clearTimeout(relogio);
      controle.abort();
    },
    mudouVisibilidade() {
      if (visivel()) void executar();
      else clearTimeout(relogio);
    },
  };
}
