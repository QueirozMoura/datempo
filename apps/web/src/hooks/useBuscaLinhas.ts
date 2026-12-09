import { useEffect, useRef, useState } from 'react';
import { buscarLinhas } from '../services/api';
import type { Linha } from '../types/dominio';

export type EstadoBusca =
  | { situacao: 'inicial' }
  | { situacao: 'carregando' }
  | { situacao: 'erro'; mensagem: string }
  | { situacao: 'pronto'; linhas: Linha[] };

export function useBuscaLinhas() {
  const [estado, setEstado] = useState<EstadoBusca>({ situacao: 'inicial' });
  const emAndamento = useRef<AbortController | null>(null);

  useEffect(() => () => emAndamento.current?.abort(), []);

  async function buscar(termo: string) {
    // Uma busca nova cancela a anterior, para a resposta velha não sobrescrever a nova.
    emAndamento.current?.abort();
    const controle = new AbortController();
    emAndamento.current = controle;
    setEstado({ situacao: 'carregando' });

    try {
      const linhas = await buscarLinhas(termo, controle.signal);
      if (!controle.signal.aborted) setEstado({ situacao: 'pronto', linhas });
    } catch (erro) {
      if (!controle.signal.aborted) {
        setEstado({ situacao: 'erro', mensagem: (erro as Error).message });
      }
    }
  }

  return { estado, buscar };
}
