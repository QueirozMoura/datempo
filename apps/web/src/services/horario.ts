const formatoSaoPaulo = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Recebe um instante ISO em UTC e devolve HH:mm:ss em São Paulo, seja qual for o fuso do aparelho. */
export function horaDeSaoPaulo(iso: string): string {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? 'horário indisponível' : formatoSaoPaulo.format(data);
}

export function segundosDesde(instante: number, agora: number): number {
  return Math.max(0, Math.floor((agora - instante) / 1000));
}
