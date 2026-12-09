import type { Linha } from '../types/dominio';

/** "origem → destino" conforme o sentido (2 = do terminal secundário para o principal). */
export function trajeto({ sentido, terminalPrincipal, terminalSecundario }: Linha): string {
  return sentido === 2
    ? `${terminalSecundario} → ${terminalPrincipal}`
    : `${terminalPrincipal} → ${terminalSecundario}`;
}
