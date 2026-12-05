// Junta todos os municípios em um único JSON e gera a API estática.
// Saídas: dist/feriados.json, dist/api/v1/*.json e cópias dentro de packages/.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listarArquivos } from './lib.mjs';

const municipios = {};
for (const { caminho } of listarArquivos()) {
  const { $schema, ...doc } = JSON.parse(readFileSync(caminho, 'utf8'));
  municipios[doc.ibge] = doc;
}
const versao = JSON.parse(readFileSync(join(ROOT, 'packages', 'js', 'package.json'), 'utf8')).version;
const pacote = { versao_dados: versao, licenca: 'CC0-1.0', fonte: 'https://github.com/phsa7/feriados-municipais-br', municipios };
const json = JSON.stringify(pacote);

const dist = join(ROOT, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'api', 'v1', 'municipios'), { recursive: true });
writeFileSync(join(dist, 'feriados.json'), json);
writeFileSync(join(dist, 'api', 'v1', 'municipios.json'), JSON.stringify(
  Object.values(municipios).map(({ ibge, municipio, uf, feriados }) => ({ ibge, municipio, uf, feriados: feriados.length })),
));
for (const doc of Object.values(municipios)) writeFileSync(join(dist, 'api', 'v1', 'municipios', `${doc.ibge}.json`), JSON.stringify(doc));

for (const destino of [join(ROOT, 'packages', 'js', 'data'), join(ROOT, 'packages', 'python', 'src', 'feriados_municipais_br', 'data')]) {
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, 'feriados.json'), json);
}
console.log(`Gerado: ${Object.keys(municipios).length} município(s).`);
