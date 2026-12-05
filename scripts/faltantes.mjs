// Gera a lista de municípios que ainda faltam: capitais e cobertura por UF.
// Uso: node scripts/faltantes.mjs [saida.html]   (padrão: dist/faltantes/index.html)
// Publicado no GitHub Pages pelo workflow "API estática"; não é commitado no main.
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, lerMunicipiosIbge, listarArquivos } from './lib.mjs';

const saida = process.argv[2] ?? join(ROOT, 'dist', 'faltantes', 'index.html');
const ibge = lerMunicipiosIbge();
const feitos = new Set(listarArquivos().map((a) => Number(a.nome.slice(0, 7))));
const todos = [...ibge.values()];
const capitais = todos.filter((m) => m.capital).sort((a, b) => a.uf.localeCompare(b.uf));
const porUf = {};
for (const m of todos) {
  porUf[m.uf] ??= { total: 0, feitos: 0 };
  porUf[m.uf].total++;
  if (feitos.has(m.codigo)) porUf[m.uf].feitos++;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const REPO = 'https://github.com/phsa7/feriados-municipais-br';
const issues = `${REPO}/issues?q=is%3Aissue+is%3Aopen+label%3A%22nova+cidade%22`;
const pct = (a, b) => ((a / b) * 100).toFixed(1);

let html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Municípios que ainda faltam · Feriados municipais do Brasil</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1f2328}
table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border-bottom:1px solid #d0d7de;padding:.35rem .5rem;text-align:left}a{color:#0b5cad}</style>
</head><body>
<h1>Municípios que ainda faltam</h1>
<p>Cobertura: <strong>${feitos.size} de ${todos.length}</strong> municípios (${pct(feitos.size, todos.length)}%).</p>
<p>Quer ajudar? Escolha uma cidade, de preferência a sua, e siga o <a href="${REPO}/blob/main/CONTRIBUTING.md">guia de contribuição</a>. Veja também as <a href="${issues}">issues abertas por cidade</a>. Qualquer município do Brasil é bem-vindo.</p>
<h2>Capitais</h2>
<table><tr><th>UF</th><th>Capital</th><th>Código IBGE</th><th>Situação</th></tr>
`;
for (const m of capitais) {
  html += `<tr><td>${m.uf}</td><td>${esc(m.nome)}</td><td>${m.codigo}</td><td>${feitos.has(m.codigo) ? '✅ feito' : 'falta'}</td></tr>\n`;
}
const dirEst = join(ROOT, 'data', 'estados');
const estFeitos = new Set(existsSync(dirEst) ? readdirSync(dirEst).map((n) => n.slice(0, 2)) : []);
html += `</table>\n<h2>Feriados estaduais</h2>\n<p>${estFeitos.size} de 27 UFs com dados. Veja as <a href="${REPO}/issues?q=is%3Aissue+is%3Aopen+label%3A%22feriado+estadual%22">issues por estado</a>.</p>\n<table><tr><th>UF</th><th>Situação</th></tr>\n`;
for (const uf of Object.keys(porUf).sort()) html += `<tr><td>${uf}</td><td>${estFeitos.has(uf) ? '✅ feito' : 'falta'}</td></tr>\n`;
html += `</table>\n<h2>Municípios por estado</h2>\n<table><tr><th>UF</th><th>Com dados</th><th>Total</th><th>Cobertura</th></tr>\n`;
for (const uf of Object.keys(porUf).sort()) {
  const { total, feitos: f } = porUf[uf];
  html += `<tr><td>${uf}</td><td>${f}</td><td>${total}</td><td>${pct(f, total)}%</td></tr>\n`;
}
html += `</table>\n<p>Lista completa de municípios e códigos IBGE: <a href="${REPO}/blob/main/data/ibge/municipios.csv">data/ibge/municipios.csv</a>.</p>\n</body></html>\n`;
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, html);
console.log(`Faltantes: ${feitos.size}/${todos.length} -> ${saida}`);
