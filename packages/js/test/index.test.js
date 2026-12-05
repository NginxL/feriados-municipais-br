import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pascoa, feriados, feriadosEstaduais, estadosDisponiveis, feriadosMunicipais, feriadosNacionais, ehFeriado, ehDiaUtil, diasUteis, somarDiasUteis, municipio, municipiosDisponiveis,
} from '../index.js';

const SAO_PAULO = 3550308;

test('pascoa', () => {
  assert.equal(pascoa(2024), '2024-03-31');
  assert.equal(pascoa(2025), '2025-04-20');
  assert.equal(pascoa(2026), '2026-04-05');
  assert.equal(pascoa(2027), '2027-03-28');
});

test('feriados nacionais respeitam o ano de início', () => {
  assert.ok(!feriadosNacionais(2023).some((f) => f.data === '2023-11-20'));
  assert.ok(feriadosNacionais(2024).some((f) => f.data === '2024-11-20'));
  assert.ok(!feriadosNacionais(1979).some((f) => f.data === '1979-10-12'));
});

test('feriados municipais de São Paulo em 2026', () => {
  const datas = feriadosMunicipais(SAO_PAULO, 2026).map((f) => f.data);
  assert.deepEqual(datas, ['2026-01-25', '2026-04-03', '2026-06-04', '2026-11-02', '2026-11-20']);
  for (const f of feriadosMunicipais(SAO_PAULO, 2026)) assert.match(f.fonte.url, /^https:\/\//);
});

test('feriados() junta nacionais e municipais sem repetir datas', () => {
  const lista = feriados(SAO_PAULO, 2026);
  const datas = lista.map((f) => f.data);
  assert.equal(new Set(datas).size, datas.length);
  assert.equal(lista.find((f) => f.data === '2026-11-20').esfera, 'nacional');
  assert.equal(lista.find((f) => f.data === '2026-01-25').esfera, 'municipal');
});

test('ehFeriado e ehDiaUtil', () => {
  assert.equal(ehFeriado('2026-06-04', SAO_PAULO), true);
  assert.equal(ehDiaUtil('2026-06-04', SAO_PAULO), false);
  assert.equal(ehDiaUtil('2026-06-05', SAO_PAULO), true);
  assert.equal(ehDiaUtil('2026-06-06', SAO_PAULO), false); // sábado
  assert.equal(ehDiaUtil(new Date(2026, 0, 26), SAO_PAULO), true);
});

test('diasUteis e somarDiasUteis', () => {
  // janeiro/2026 em SP: 22 dias de semana, menos 01/01 (quinta); 25/01 cai num domingo
  assert.equal(diasUteis('2026-01-01', '2026-01-31', SAO_PAULO), 21);
  assert.equal(somarDiasUteis('2026-06-03', 1, SAO_PAULO), '2026-06-05');
  assert.equal(somarDiasUteis('2026-06-05', -1, SAO_PAULO), '2026-06-03');
});

test('município sem dados', () => {
  assert.equal(municipio(1100205), null);
  assert.throws(() => feriados(1100205, 2026), /Ainda não temos dados/);
  assert.ok(municipiosDisponiveis().length >= 1);
});

test('feriados estaduais entram no cálculo', () => {
  assert.ok(estadosDisponiveis().includes('SP'));
  assert.deepEqual(feriadosEstaduais('SP', 2026).map((f) => f.data), ['2026-07-09']);
  const f = feriados(SAO_PAULO, 2026).find((x) => x.data === '2026-07-09');
  assert.equal(f.esfera, 'estadual');
  assert.equal(ehDiaUtil('2026-07-09', SAO_PAULO), false);
  // Manaus (AM) ainda sem dados estaduais: não quebra
  assert.ok(feriados(1302603, 2026).length > 0);
  assert.throws(() => feriadosEstaduais('AM', 2026), /Ainda não temos/);
});
