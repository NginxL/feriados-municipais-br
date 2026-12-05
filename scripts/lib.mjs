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

// ---- Conferência de links (docs/REVISAO.md) ----
const ENCURTADORES = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'encurtador.com.br', 'rebrand.ly',
  'ow.ly', 'buff.ly', 's.id', 'shorturl.at', 'tiny.cc', 'rb.gy', 'v.gd', 'bl.ink', 'short.io', 'l.ead.me']);
export const DOMINIOS_PERMITIDOS = /(\.gov\.br|\.leg\.br|\.jus\.br|\.mp\.br|(^|\.)leismunicipais\.com\.br|(^|\.)normasbrasil\.com\.br)$/;

/** Retorna a lista de problemas da URL (vazia se for aceitável). Não acessa a rede. */
export function problemasUrl(bruta) {
  const p = [];
  if (typeof bruta !== 'string') return ['não é texto'];
  if (bruta.length > 500) p.push('muito longa');
  if (/[^\x21-\x7e]/.test(bruta)) p.push('contém espaços ou caracteres não ASCII (possível imitação de letras)');
  if (bruta.includes('\\')) p.push('contém barra invertida');
  let u;
  try { u = new URL(bruta); } catch { return [...p, 'não é um endereço válido']; }
  if (u.protocol !== 'https:') p.push('precisa usar https');
  if (u.username || u.password) p.push('contém usuário/senha antes do domínio (truque com @)');
  if (u.port) p.push('contém porta');
  const host = u.hostname.toLowerCase();
  if (/^\d+(\.\d+){3}$/.test(host) || host.startsWith('[')) p.push('usa endereço IP em vez de domínio');
  if (host.split('.').some((r) => r.startsWith('xn--'))) p.push('domínio com caracteres internacionais (punycode)');
  if (ENCURTADORES.has(host) || ENCURTADORES.has(host.replace(/^www\./, ''))) p.push('encurtador de link');
  return p;
}

/** true se o domínio está na lista de fontes permitidas para abrir. */
export function dominioPermitido(bruta) {
  try { return DOMINIOS_PERMITIDOS.test(new URL(bruta).hostname.toLowerCase()); } catch { return false; }
}
