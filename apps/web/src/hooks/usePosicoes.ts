import { useEffect, useState } from 'react';
import { buscarPosicoes } from '../services/api';
import { iniciarPolling } from '../services/polling';
import type { PosicoesLinha } from '../types/dominio';

const INTERVALO_MS = 15_000;

export interface EstadoPosicoes {
  codigoLinha: number | null;
  /** Última resposta com sucesso; continua preenchida se uma atualização falhar. */
  posicoes: PosicoesLinha | null;
  erro: string | null;
  /** Date.now() da última resposta com sucesso. */
  recebidoEm: number | null;
}

const vazio = (codigoLinha: number | null): EstadoPosicoes => ({
  codigoLinha,
  posicoes: null,
  erro: null,
  recebidoEm: null,
});

export function usePosicoes(codigoLinha: number | null): EstadoPosicoes {
  const [estado, setEstado] = useState(() => vazio(null));

  useEffect(() => {
    setEstado(vazio(codigoLinha));
    if (codigoLinha === null) return;

    const polling = iniciarPolling({
      buscar: (sinal) => buscarPosicoes(codigoLinha, sinal),
      aoSucesso: (posicoes) =>
        setEstado({ codigoLinha, posicoes, erro: null, recebidoEm: Date.now() }),
      aoErro: (erro) => setEstado((anterior) => ({ ...anterior, erro: (erro as Error).message })),
      intervaloMs: INTERVALO_MS,
      visivel: () => document.visibilityState === 'visible',
    });
    document.addEventListener('visibilitychange', polling.mudouVisibilidade);

    return () => {
      document.removeEventListener('visibilitychange', polling.mudouVisibilidade);
      polling.parar();
    };
  }, [codigoLinha]);

  // Entre trocar de linha e o efeito rodar, não mostra os dados da linha anterior.
  return estado.codigoLinha === codigoLinha ? estado : vazio(codigoLinha);
}
