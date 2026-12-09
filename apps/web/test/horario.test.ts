import assert from 'node:assert/strict';
import { test } from 'node:test';
import { horaDeSaoPaulo, segundosDesde } from '../src/services/horario';

test('converte UTC para o horário de São Paulo', () => {
  assert.equal(horaDeSaoPaulo('2026-12-09T01:56:42Z'), '22:56:42');
});

test('meia-noite em São Paulo aparece como 00, não 24', () => {
  assert.equal(horaDeSaoPaulo('2026-12-09T03:00:05Z'), '00:00:05');
});

test('data inválida não quebra', () => {
  assert.equal(horaDeSaoPaulo(''), 'horário indisponível');
});

test('segundos desde um instante, sem números negativos', () => {
  assert.equal(segundosDesde(1_000, 13_900), 12);
  assert.equal(segundosDesde(5_000, 4_000), 0);
});
