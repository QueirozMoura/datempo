import { useState, type FormEvent } from 'react';

interface Props {
  carregando: boolean;
  aoBuscar(termo: string): void;
}

export function BuscaLinha({ carregando, aoBuscar }: Props) {
  const [termo, setTermo] = useState('');

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!termo.trim()) return;
    // Fecha o teclado do celular para os resultados aparecerem.
    (document.activeElement as HTMLElement | null)?.blur();
    aoBuscar(termo.trim());
  }

  return (
    <form onSubmit={enviar} role="search" className="flex gap-2">
      <input
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder="Número ou nome da linha (ex.: 8000)"
        aria-label="Buscar linha de ônibus"
        enterKeyHint="search"
        className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base"
      />
      <button
        type="submit"
        disabled={carregando || !termo.trim()}
        className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
      >
        Buscar
      </button>
    </form>
  );
}
