import { useEffect, useState } from 'react';
import type { EstadoPosicoes } from '../hooks/usePosicoes';
import { segundosDesde } from '../services/horario';

export function StatusAtualizacao({ posicoes, erro, recebidoEm }: EstadoPosicoes) {
  const agora = useAgora();

  if (!posicoes) {
    return erro ? (
      <p role="alert" className="text-sm text-red-700">
        {erro} Tentando de novo a cada 15 segundos.
      </p>
    ) : (
      <p className="text-sm">Carregando ônibus…</p>
    );
  }

  const segundos = segundosDesde(recebidoEm!, agora);

  return (
    <div className="space-y-1 text-sm">
      {posicoes.onibus.length === 0 ? (
        <p className="font-semibold">Nenhum ônibus circulando agora.</p>
      ) : (
        <p className="font-semibold">{posicoes.onibus.length} ônibus no mapa</p>
      )}
      <p className="text-slate-600">
        Atualizado há {segundos} {segundos === 1 ? 'segundo' : 'segundos'}
      </p>
      {erro && (
        <p role="alert" className="text-red-700">
          Falha ao atualizar: {erro}
        </p>
      )}
    </div>
  );
}

function useAgora() {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(relogio);
  }, []);
  return agora;
}
