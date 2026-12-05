// Junta todos os municípios em um único JSON e gera a API estática.
// Saídas: dist/feriados.json, dist/api/v1/*.json e cópias dentro de packages/.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import { ROOT, listarArquivos } from './lib.mjs';

const municipios = {};
for (const { caminho } of listarArquivos()) {
  const { $schema, ...doc } = JSON.parse(readFileSync(caminho, 'utf8'));
  municipios[doc.ibge] = doc;
}
const estados = {};
const dirEstados = join(ROOT, 'data', 'estados');
for (const nome of existsSync(dirEstados) ? readdirSync(dirEstados).sort() : []) {
  const { $schema, ...doc } = JSON.parse(readFileSync(join(dirEstados, nome), 'utf8'));
  estados[doc.uf] = doc;
}
const versao = JSON.parse(readFileSync(join(ROOT, 'packages', 'js', 'package.json'), 'utf8')).version;
const pacote = { versao_dados: versao, licenca: 'CC0-1.0', fonte: 'https://github.com/phsa7/feriados-municipais-br', estados, municipios };
const json = JSON.stringify(pacote);

const dist = join(ROOT, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'api', 'v1', 'municipios'), { recursive: true });
mkdirSync(join(dist, 'api', 'v1', 'estados'), { recursive: true });
for (const doc of Object.values(estados)) writeFileSync(join(dist, 'api', 'v1', 'estados', `${doc.uf}.json`), JSON.stringify(doc));
writeFileSync(join(dist, 'feriados.json'), json);
writeFileSync(join(dist, 'api', 'v1', 'municipios.json'), JSON.stringify(
  Object.values(municipios).map(({ ibge, municipio, uf, feriados }) => ({ ibge, municipio, uf, feriados: feriados.length })),
));
for (const doc of Object.values(municipios)) writeFileSync(join(dist, 'api', 'v1', 'municipios', `${doc.ibge}.json`), JSON.stringify(doc));

for (const destino of [join(ROOT, 'packages', 'js', 'data'), join(ROOT, 'packages', 'python', 'src', 'feriados_municipais_br', 'data')]) {
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, 'feriados.json'), json);
}
console.log(`Gerado: ${Object.keys(municipios).length} município(s), ${Object.keys(estados).length} estado(s).`);
