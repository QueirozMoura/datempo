export interface Linha {
  codigoLinha: number;
  letreiro: string;
  sentido: number;
  circular: boolean;
  terminalPrincipal: string;
  terminalSecundario: string;
}

export interface Parada {
  codigoParada: number;
  nome: string;
  endereco: string;
  latitude: number;
  longitude: number;
}

export interface Onibus {
  prefixo: string;
  acessivel: boolean;
  latitude: number;
  longitude: number;
  /** UTC, ISO 8601 */
  atualizadoEm: string;
}

export interface PosicoesLinha {
  codigoLinha: number;
  /** HH:mm, como a API envia */
  horarioReferencia: string;
  onibus: Onibus[];
}

export interface OnibusPrevisto extends Onibus {
  /** HH:mm, como a API envia */
  horarioPrevisto: string;
}

export interface LinhaPrevista {
  codigoLinha: number;
  letreiro: string;
  sentido: number;
  destino: string;
  origem: string;
  quantidadeOnibus: number;
  onibus: OnibusPrevisto[];
}

export interface PrevisaoParada {
  horarioReferencia: string;
  parada: {
    codigoParada: number;
    nome: string;
    latitude: number;
    longitude: number;
  };
  linhas: LinhaPrevista[];
}
