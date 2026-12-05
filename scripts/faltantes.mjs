// Gera FALTANTES.md: capitais e contagem por UF de municípios ainda sem dados.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, lerMunicipiosIbge, listarArquivos } from './lib.mjs';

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
const issue = (m) => `https://github.com/phsa7/feriados-municipais-br/issues/new?template=adicionar-cidade.yml&title=${encodeURIComponent(`[Cidade] ${m.nome} (${m.uf})`)}`;

let md = `# Municípios que ainda faltam\n\n`;
md += `> Arquivo gerado automaticamente por \`node scripts/faltantes.mjs\`. Não edite à mão.\n\n`;
md += `Cobertura: **${feitos.size} de ${todos.length}** municípios (${((feitos.size / todos.length) * 100).toFixed(2)}%).\n\n`;
md += `Quer ajudar? Escolha uma cidade, de preferência a sua, e siga o [guia de contribuição](CONTRIBUTING.md). `;
md += `Qualquer município do Brasil é bem-vindo, não só os listados abaixo.\n\n`;
md += `## Capitais\n\n| UF | Capital | Código IBGE | Situação |\n|---|---|---|---|\n`;
for (const m of capitais) {
  md += `| ${m.uf} | ${m.nome} | ${m.codigo} | ${feitos.has(m.codigo) ? '✅ feito' : `[adicionar](${issue(m)})`} |\n`;
}
md += `\n## Por estado\n\n| UF | Com dados | Total | Cobertura |\n|---|---|---|---|\n`;
for (const uf of Object.keys(porUf).sort()) {
  const { total, feitos: f } = porUf[uf];
  md += `| ${uf} | ${f} | ${total} | ${((f / total) * 100).toFixed(1)}% |\n`;
}
md += `\nA lista completa de municípios e códigos IBGE está em [data/ibge/municipios.csv](data/ibge/municipios.csv).\n`;
writeFileSync(join(ROOT, 'FALTANTES.md'), md);
console.log(`FALTANTES.md: ${feitos.size}/${todos.length}`);
