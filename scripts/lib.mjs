import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = join(ROOT, 'data', 'municipios');

export function lerMunicipiosIbge() {
  const linhas = readFileSync(join(ROOT, 'data', 'ibge', 'municipios.csv'), 'utf8').trim().split('\n').slice(1);
  const mapa = new Map();
  for (const linha of linhas) {
    const [codigo, nome, uf, capital] = linha.split(',');
    mapa.set(Number(codigo), { codigo: Number(codigo), nome, uf, capital: capital === '1' });
  }
  return mapa;
}

export function listarArquivos() {
  const arquivos = [];
  for (const uf of readdirSync(DATA_DIR).sort()) {
    const dir = join(DATA_DIR, uf);
    if (!statSync(dir).isDirectory()) continue;
    for (const nome of readdirSync(dir).sort()) arquivos.push({ uf, nome, caminho: join(dir, nome) });
  }
  return arquivos;
}
