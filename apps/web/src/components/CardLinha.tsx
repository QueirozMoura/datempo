import { trajeto } from '../services/linha';
import type { Linha } from '../types/dominio';

interface Props {
  linha: Linha;
  aoEscolher?(linha: Linha): void;
}

/** Sem `aoEscolher`, mostra a linha selecionada em vez de um botão. */
export function CardLinha({ linha, aoEscolher }: Props) {
  const conteudo = (
    <>
      <span className="block font-bold text-blue-800">{linha.letreiro}</span>
      <span className="block text-sm text-slate-700">{trajeto(linha)}</span>
    </>
  );
  const estilo = 'block w-full rounded-lg border border-slate-200 p-3 text-left';

  return aoEscolher ? (
    <button type="button" onClick={() => aoEscolher(linha)} className={`${estilo} hover:bg-blue-50`}>
      {conteudo}
    </button>
  ) : (
    <div className={`${estilo} bg-blue-50`}>{conteudo}</div>
  );
}
