import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trajeto } from '../src/services/linha';

const linha = {
  codigoLinha: 1273,
  letreiro: '8000-10',
  sentido: 1,
  circular: false,
  terminalPrincipal: 'PÇA. RAMOS',
  terminalSecundario: 'TERM. LAPA',
};

test('sentido 1 vai do terminal principal para o secundário', () => {
  assert.equal(trajeto(linha), 'PÇA. RAMOS → TERM. LAPA');
});

test('sentido 2 inverte os terminais', () => {
  assert.equal(trajeto({ ...linha, sentido: 2 }), 'TERM. LAPA → PÇA. RAMOS');
});
