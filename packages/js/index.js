import { readFileSync } from 'node:fs';

const base = JSON.parse(readFileSync(new URL('./data/feriados.json', import.meta.url), 'utf8'));

/** Feriados nacionais (Lei nº 662/1949 com a redação da Lei nº 10.607/2002, Lei nº 6.802/1980 e Lei nº 14.759/2023). */
const NACIONAIS = [
  { data: '01-01', nome: 'Confraternização Universal', norma: 'Lei nº 662/1949' },
  { data: '04-21', nome: 'Tiradentes', norma: 'Lei nº 662/1949' },
  { data: '05-01', nome: 'Dia do Trabalho', norma: 'Lei nº 662/1949' },
  { data: '09-07', nome: 'Independência do Brasil', norma: 'Lei nº 662/1949' },
  { data: '10-12', nome: 'Nossa Senhora Aparecida', norma: 'Lei nº 6.802/1980', desde: 1980 },
  { data: '11-02', nome: 'Finados', norma: 'Lei nº 662/1949' },
  { data: '11-15', nome: 'Proclamação da República', norma: 'Lei nº 662/1949' },
  { data: '11-20', nome: 'Dia Nacional de Zumbi e da Consciência Negra', norma: 'Lei nº 14.759/2023', desde: 2024 },
  { data: '12-25', nome: 'Natal', norma: 'Lei nº 662/1949' },
];

const pad = (n) => String(n).padStart(2, '0');
const iso = (ano, mes, dia) => `${ano}-${pad(mes)}-${pad(dia)}`;

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(ano, mes, dia);
}

function paraIso(data) {
  if (data instanceof Date) {
    if (Number.isNaN(data.getTime())) throw new TypeError('Data inválida');
    return iso(data.getFullYear(), data.getMonth() + 1, data.getDate());
  }
  if (typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data)) return data;
  throw new TypeError('Use um Date ou uma string no formato AAAA-MM-DD');
}

function somarDias(dataIso, dias) {
  const [a, m, d] = dataIso.split('-').map(Number);
  const t = new Date(Date.UTC(a, m - 1, d + dias));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

const diaDaSemana = (dataIso) => {
  const [a, m, d] = dataIso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
};

const vale = (f, ano) => (f.desde === undefined || ano >= f.desde) && (f.ate === undefined || ano <= f.ate);

/** Dados do município (nome, UF e feriados cadastrados) ou null se ainda não houver dados. */
export function municipio(ibge) {
  return base.municipios[Number(ibge)] ?? null;
}

/** Lista de municípios com dados: [{ ibge, municipio, uf }]. */
export function municipiosDisponiveis() {
  return Object.values(base.municipios).map(({ ibge, municipio: nome, uf }) => ({ ibge, municipio: nome, uf }));
}

/** Feriados nacionais de um ano. */
export function feriadosNacionais(ano) {
  return NACIONAIS.filter((f) => vale(f, ano)).map((f) => ({
    data: `${ano}-${f.data}`, nome: f.nome, esfera: 'nacional', fonte: { norma: f.norma },
  }));
}

/** UFs que já têm feriados estaduais cadastrados. */
export function estadosDisponiveis() {
  return Object.keys(base.estados ?? {}).sort();
}

const expandir = (lista, ano, esfera) => {
  const p = pascoa(ano);
  return lista.filter((f) => vale(f, ano)).map((f) => ({
    data: f.data ? `${ano}-${f.data}` : somarDias(p, f.pascoa), nome: f.nome, esfera, fonte: f.fonte,
  })).sort((a, b) => a.data.localeCompare(b.data));
};

/** Feriados estaduais de um ano. Lança erro se a UF ainda não tiver dados (veja estadosDisponiveis()). */
export function feriadosEstaduais(uf, ano) {
  const e = base.estados?.[String(uf).toUpperCase()];
  if (!e) throw new RangeError(`Ainda não temos os feriados estaduais de ${uf}. Contribua: https://github.com/phsa7/feriados-municipais-br`);
  return expandir(e.feriados, ano, 'estadual');
}

/** Feriados municipais de um ano. Lança erro se o município ainda não tiver dados. */
export function feriadosMunicipais(ibge, ano) {
  const m = municipio(ibge);
  if (!m) throw new RangeError(`Ainda não temos dados do município ${ibge}. Contribua: https://github.com/phsa7/feriados-municipais-br`);
  return expandir(m.feriados, ano, 'municipal');
}

/**
 * Feriados nacionais, estaduais e municipais de um ano, em ordem de data.
 * Se dois caem no mesmo dia, fica o de esfera mais ampla (nacional > estadual > municipal).
 * Os estaduais só entram se a UF do município já tiver dados (veja estadosDisponiveis()).
 */
export function feriados(ibge, ano) {
  const mun = feriadosMunicipais(ibge, ano);
  const uf = municipio(ibge).uf;
  const est = base.estados?.[uf] ? feriadosEstaduais(uf, ano) : [];
  const vistos = new Set();
  const lista = [];
  for (const f of [...feriadosNacionais(ano), ...est, ...mun]) {
    if (vistos.has(f.data)) continue;
    vistos.add(f.data);
    lista.push(f);
  }
  return lista.sort((a, b) => a.data.localeCompare(b.data));
}

const cache = new Map();
function datasFeriado(ibge, ano) {
  const chave = `${ibge}:${ano}`;
  if (!cache.has(chave)) cache.set(chave, new Set(feriados(ibge, ano).map((f) => f.data)));
  return cache.get(chave);
}

/** true se a data é feriado nacional, estadual ou municipal no município. */
export function ehFeriado(data, ibge) {
  const d = paraIso(data);
  return datasFeriado(ibge, Number(d.slice(0, 4))).has(d);
}

/** true se a data é de segunda a sexta e não é feriado nacional, estadual ou municipal. */
export function ehDiaUtil(data, ibge) {
  const d = paraIso(data);
  const s = diaDaSemana(d);
  return s !== 0 && s !== 6 && !ehFeriado(d, ibge);
}

/** Quantidade de dias úteis entre inicio e fim, incluindo as duas pontas. */
export function diasUteis(inicio, fim, ibge) {
  let d = paraIso(inicio);
  const f = paraIso(fim);
  let total = 0;
  while (d <= f) {
    if (ehDiaUtil(d, ibge)) total++;
    d = somarDias(d, 1);
  }
  return total;
}

/** Soma (ou subtrai, se negativo) n dias úteis a partir da data. Retorna AAAA-MM-DD. */
export function somarDiasUteis(data, n, ibge) {
  let d = paraIso(data);
  const passo = n < 0 ? -1 : 1;
  let faltam = Math.abs(n);
  while (faltam > 0) {
    d = somarDias(d, passo);
    if (ehDiaUtil(d, ibge)) faltam--;
  }
  return d;
}

export const versaoDados = base.versao_dados;
