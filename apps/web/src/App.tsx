import { useState } from 'react';
import { BuscaLinha } from './components/BuscaLinha';
import { CardLinha } from './components/CardLinha';
import { MapaOnibus } from './components/MapaOnibus';
import { StatusAtualizacao } from './components/StatusAtualizacao';
import { useBuscaLinhas } from './hooks/useBuscaLinhas';
import { usePosicoes } from './hooks/usePosicoes';
import type { Linha } from './types/dominio';

export function App() {
  const { estado, buscar } = useBuscaLinhas();
  const [selecionada, setSelecionada] = useState<Linha | null>(null);
  const posicoes = usePosicoes(selecionada?.codigoLinha ?? null);

  function novaBusca(termo: string) {
    setSelecionada(null);
    void buscar(termo);
  }

  // Celular: mapa em cima e painel embaixo. Telas largas: painel à esquerda.
  return (
    <main className="flex h-dvh flex-col md:flex-row-reverse">
      <section aria-label="Mapa" className="isolate min-h-0 flex-1">
        <MapaOnibus posicoes={posicoes.posicoes} />
      </section>
      <aside className="flex max-h-[55dvh] flex-col gap-3 overflow-y-auto border-t border-slate-200 bg-white p-3 md:max-h-none md:w-96 md:border-t-0 md:border-r">
        <h1 className="text-lg font-bold text-blue-800">DáTempo</h1>
        <BuscaLinha carregando={estado.situacao === 'carregando'} aoBuscar={novaBusca} />

        {selecionada ? (
          <>
            <CardLinha linha={selecionada} />
            <StatusAtualizacao {...posicoes} />
            <button
              type="button"
              onClick={() => setSelecionada(null)}
              className="self-start text-sm font-semibold text-blue-700 underline"
            >
              Trocar linha
            </button>
          </>
        ) : (
          <div aria-live="polite">
            {estado.situacao === 'carregando' && <p>Buscando linhas…</p>}
            {estado.situacao === 'erro' && <p className="text-red-700">{estado.mensagem}</p>}
            {estado.situacao === 'pronto' && estado.linhas.length === 0 && (
              <p>Nenhuma linha encontrada.</p>
            )}
            {estado.situacao === 'pronto' && (
              <ul className="space-y-2">
                {estado.linhas.map((linha) => (
                  <li key={linha.codigoLinha}>
                    <CardLinha linha={linha} aoEscolher={setSelecionada} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>
    </main>
  );
}
