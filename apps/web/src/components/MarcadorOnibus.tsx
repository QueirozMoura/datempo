import { divIcon } from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { horaDeSaoPaulo } from '../services/horario';
import type { Onibus } from '../types/dominio';

// Criado uma vez só: um ícone novo a cada atualização recriaria o elemento no mapa.
const icone = divIcon({
  className: '',
  html: `<span class="flex size-8 items-center justify-center rounded-full border-2 border-white bg-blue-700 shadow-md">
    <svg viewBox="0 0 24 24" class="size-5 fill-white" aria-hidden="true">
      <path d="M12 2C8 2 4 2.5 4 6v10c0 .9.4 1.7 1 2.2V20a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h8v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1.8c.6-.5 1-1.3 1-2.2V6c0-3.5-4-4-8-4ZM7.5 17a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm9 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18 11H6V6h12v5Z"/>
    </svg>
  </span>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

export function MarcadorOnibus({ onibus }: { onibus: Onibus }) {
  const nome = `Ônibus ${onibus.prefixo}`;

  return (
    <Marker position={[onibus.latitude, onibus.longitude]} icon={icone} title={nome}>
      <Popup>
        <strong>{nome}</strong>
        <br />
        Acessível: {onibus.acessivel ? 'sim' : 'não'}
        <br />
        Última atualização: {horaDeSaoPaulo(onibus.atualizadoEm)} (horário de SP)
      </Popup>
    </Marker>
  );
}
