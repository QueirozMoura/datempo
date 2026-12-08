// Respostas brutas da API Olho Vivo v2.1, com os nomes de campo da documentação oficial.

export interface LinhaBruta {
  cl: number; // código identificador da linha (um por sentido)
  lc: boolean; // linha circular
  lt: string; // primeira parte do letreiro
  tl: number; // segunda parte do letreiro
  sl: number; // sentido: 1 principal→secundário, 2 secundário→principal
  tp: string; // letreiro do terminal principal para o secundário
  ts: string; // letreiro do terminal secundário para o principal
}

export interface ParadaBruta {
  cp: number; // código da parada
  np: string; // nome da parada
  ed: string; // endereço
  py: number; // latitude
  px: number; // longitude
}

export interface OnibusBruto {
  p: string | number; // prefixo
  a: boolean; // acessível
  ta: string; // horário da captura (UTC, ISO 8601)
  py: number; // latitude
  px: number; // longitude
}

export interface PosicaoLinhaBruta {
  hr: string; // horário de referência (HH:mm)
  vs: OnibusBruto[] | null;
}

export interface OnibusPrevisaoBruto extends OnibusBruto {
  t: string; // horário previsto de chegada (HH:mm)
}

export interface LinhaPrevisaoBruta {
  c: string; // letreiro completo
  cl: number;
  sl: number;
  lt0: string; // destino
  lt1: string; // origem
  qv: number; // quantidade de veículos
  vs: OnibusPrevisaoBruto[];
}

export interface PrevisaoParadaBruta {
  hr: string;
  p: {
    cp: number; // código da parada
    np: string; // nome da parada
    py: number;
    px: number;
    l: LinhaPrevisaoBruta[];
  } | null;
}
