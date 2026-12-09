import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import type { PosicoesLinha } from '../types/dominio';
import { MarcadorOnibus } from './MarcadorOnibus';

const SAO_PAULO: [number, number] = [-23.55052, -46.633308];

export function MapaOnibus({ posicoes }: { posicoes: PosicoesLinha | null }) {
  return (
    <MapContainer center={SAO_PAULO} zoom={12} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <AjustarTamanho />
      <Enquadrar posicoes={posicoes} />
      {posicoes?.onibus.map((onibus) => (
        <MarcadorOnibus key={`${posicoes.codigoLinha}-${onibus.prefixo}`} onibus={onibus} />
      ))}
    </MapContainer>
  );
}

/** O painel muda de altura; sem isto o Leaflet deixa faixas cinzas no mapa. */
function AjustarTamanho() {
  const mapa = useMap();
  useEffect(() => {
    const observador = new ResizeObserver(() => mapa.invalidateSize());
    observador.observe(mapa.getContainer());
    return () => observador.disconnect();
  }, [mapa]);
  return null;
}

/** Enquadra os ônibus só na primeira carga de cada linha, para não desfazer o zoom do usuário. */
function Enquadrar({ posicoes }: { posicoes: PosicoesLinha | null }) {
  const mapa = useMap();
  const enquadrada = useRef<number | null>(null);

  useEffect(() => {
    if (!posicoes) {
      enquadrada.current = null;
      return;
    }
    if (enquadrada.current === posicoes.codigoLinha || posicoes.onibus.length === 0) return;

    enquadrada.current = posicoes.codigoLinha;
    mapa.invalidateSize();
    mapa.fitBounds(
      posicoes.onibus.map((o): [number, number] => [o.latitude, o.longitude]),
      { padding: [40, 40], maxZoom: 15 },
    );
  }, [mapa, posicoes]);

  return null;
}
