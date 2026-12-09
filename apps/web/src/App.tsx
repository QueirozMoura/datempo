import { useState } from 'react';
import { BuscaLinha } from './components/BuscaLinha';
import { CardLinha } from './components/CardLinha';
import { useBuscaLinhas } from './hooks/useBuscaLinhas';
import type { Linha } from './types/dominio';

export function App() {
  const { estado, buscar } = useBuscaLinhas();
  const [selecionada, setSelecionada] = useState<Linha | null>(null);

  function novaBusca(termo: string) {
    setSelecionada(null);
    void buscar(termo);
  }

  return (
    <main className="flex h-dvh flex-col gap-3 overflow-y-auto p-3">
      <h1 className="text-lg font-bold text-blue-800">DáTempo</h1>
      <BuscaLinha carregando={estado.situacao === 'carregando'} aoBuscar={novaBusca} />

      {selecionada ? (
        <>
          <CardLinha linha={selecionada} />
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
    </main>
  );
}
