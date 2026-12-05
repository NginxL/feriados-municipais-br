// Valida todos os arquivos em data/municipios e data/estados. Sem dependências: rode com `node scripts/validar.mjs`.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { relative, join } from 'node:path';
import { ROOT, lerMunicipiosIbge, listarArquivos, problemasUrl, dominioPermitido } from './lib.mjs';

const ibge = lerMunicipiosIbge();
const erros = [];
const UFS = { RO: 'Rondônia', AC: 'Acre', AM: 'Amazonas', RR: 'Roraima', PA: 'Pará', AP: 'Amapá', TO: 'Tocantins', MA: 'Maranhão', PI: 'Piauí', CE: 'Ceará', RN: 'Rio Grande do Norte', PB: 'Paraíba', PE: 'Pernambuco', AL: 'Alagoas', SE: 'Sergipe', BA: 'Bahia', MG: 'Minas Gerais', ES: 'Espírito Santo', RJ: 'Rio de Janeiro', SP: 'São Paulo', PR: 'Paraná', SC: 'Santa Catarina', RS: 'Rio Grande do Sul', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', GO: 'Goiás', DF: 'Distrito Federal' };
const CHAVES_ESTADO = new Set(['$schema', 'uf', 'estado', 'feriados']);
const CHAVES_MUNICIPIO = new Set(['$schema', 'ibge', 'municipio', 'uf', 'feriados']);
const CHAVES_FERIADO = new Set(['nome', 'data', 'pascoa', 'desde', 'ate', 'fonte']);
const CHAVES_FONTE = new Set(['norma', 'url', 'verificacao', 'consultado_em', 'observacao']);
const VERIFICACOES = new Set(['texto_da_lei', 'documento_oficial', 'secundaria']);
const DIAS_NO_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// Campos de texto curtos e sem marcação, para evitar conteúdo escondido (ver docs/REVISAO.md).
const LIMITES = { nome: 120, municipio: 80, estado: 40, norma: 300, observacao: 500 };
const PROIBIDOS = /[<>`\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\u{E0000}-\u{E007F}]/u;
const avisos = [];
function texto(valor, campo, onde, erro) {
  if (typeof valor !== 'string') return;
  if (valor.length > LIMITES[campo]) erro(`${onde}: "${campo}" tem ${valor.length} caracteres (máximo ${LIMITES[campo]})`);
  if (PROIBIDOS.test(valor)) erro(`${onde}: "${campo}" contém caracteres não permitidos (quebra de linha, <, >, crase ou caracteres invisíveis)`);
}

function extras(obj, permitidas, onde, erro) {
  for (const k of Object.keys(obj)) if (!permitidas.has(k)) erro(`${onde}: campo desconhecido "${k}"`);
}

const arquivos = listarArquivos();
for (const { uf, nome, caminho } of arquivos) {
  const rel = relative(ROOT, caminho);
  const erro = (msg) => erros.push(`${rel}: ${msg}`);
  if (!/^\d{7}\.json$/.test(nome)) { erro('o nome do arquivo deve ser o código IBGE de 7 dígitos seguido de .json'); continue; }
  let doc;
  try { doc = JSON.parse(readFileSync(caminho, 'utf8')); } catch (e) { erro(`JSON inválido (${e.message})`); continue; }
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) { erro('o arquivo deve conter um objeto'); continue; }
  extras(doc, CHAVES_MUNICIPIO, 'raiz', erro);
  texto(doc.municipio, 'municipio', 'raiz', erro);

  const codigo = Number(nome.slice(0, 7));
  if (doc.ibge !== codigo) erro(`"ibge" (${doc.ibge}) deve ser igual ao nome do arquivo (${codigo})`);
  const oficial = ibge.get(codigo);
  if (!oficial) erro(`código IBGE ${codigo} não existe na lista de municípios (data/ibge/municipios.csv)`);
  else {
    if (doc.municipio !== oficial.nome) erro(`"municipio" deve ser "${oficial.nome}" (nome oficial do IBGE), encontrado "${doc.municipio}"`);
    if (doc.uf !== oficial.uf) erro(`"uf" deve ser "${oficial.uf}", encontrado "${doc.uf}"`);
    if (uf !== oficial.uf) erro(`o arquivo deve ficar na pasta data/municipios/${oficial.uf}/`);
  }

  validarFeriados(doc, rel, erro);
}

// Estados: data/estados/UF.json
const DIR_ESTADOS = join(ROOT, 'data', 'estados');
const estados = existsSync(DIR_ESTADOS) ? readdirSync(DIR_ESTADOS).sort() : [];
for (const nome of estados) {
  const caminho = join(DIR_ESTADOS, nome);
  const rel = relative(ROOT, caminho);
  const erro = (msg) => erros.push(`${rel}: ${msg}`);
  const m = /^([A-Z]{2})\.json$/.exec(nome);
  if (!m || !UFS[m[1]]) { erro('o nome do arquivo deve ser a sigla da UF seguida de .json, ex.: SP.json'); continue; }
  let doc;
  try { doc = JSON.parse(readFileSync(caminho, 'utf8')); } catch (e) { erro(`JSON inválido (${e.message})`); continue; }
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) { erro('o arquivo deve conter um objeto'); continue; }
  extras(doc, CHAVES_ESTADO, 'raiz', erro);
  texto(doc.estado, 'estado', 'raiz', erro);
  if (doc.uf !== m[1]) erro(`"uf" deve ser "${m[1]}"`);
  if (doc.estado !== UFS[m[1]]) erro(`"estado" deve ser "${UFS[m[1]]}"`);
  validarFeriados(doc, rel, erro);
}

function validarFeriados(doc, rel, erro) {
  if (!Array.isArray(doc.feriados) || doc.feriados.length === 0) return erro('"feriados" deve ser uma lista com pelo menos um feriado');
  const vistos = new Set();
  doc.feriados.forEach((f, i) => {
    const onde = `feriados[${i}]${f && f.nome ? ` (${f.nome})` : ''}`;
    if (typeof f !== 'object' || f === null) return erro(`${onde}: deve ser um objeto`);
    extras(f, CHAVES_FERIADO, onde, erro);
    texto(f.nome, 'nome', onde, erro);
    if (typeof f.nome !== 'string' || f.nome.trim().length < 3) erro(`${onde}: "nome" é obrigatório`);
    const temData = 'data' in f, temPascoa = 'pascoa' in f;
    if (temData === temPascoa) erro(`${onde}: informe exatamente um entre "data" (MM-DD) e "pascoa" (dias em relação à Páscoa)`);
    if (temData) {
      const m = /^(\d{2})-(\d{2})$/.exec(String(f.data));
      if (!m || +m[1] < 1 || +m[1] > 12 || +m[2] < 1 || +m[2] > DIAS_NO_MES[+m[1] - 1]) erro(`${onde}: "data" deve estar no formato MM-DD e ser uma data válida`);
    }
    if (temPascoa && (!Number.isInteger(f.pascoa) || f.pascoa < -60 || f.pascoa > 70)) erro(`${onde}: "pascoa" deve ser um inteiro entre -60 e 70`);
    for (const k of ['desde', 'ate']) if (k in f && (!Number.isInteger(f[k]) || f[k] < 1800)) erro(`${onde}: "${k}" deve ser um ano`);
    if ('desde' in f && 'ate' in f && f.ate < f.desde) erro(`${onde}: "ate" não pode ser anterior a "desde"`);
    const chave = temData ? `d${f.data}` : `p${f.pascoa}`;
    if (vistos.has(chave)) erro(`${onde}: feriado repetido na mesma data`);
    vistos.add(chave);

    const fonte = f.fonte;
    if (typeof fonte !== 'object' || fonte === null) return erro(`${onde}: "fonte" é obrigatória (norma, url, verificacao, consultado_em)`);
    extras(fonte, CHAVES_FONTE, `${onde}.fonte`, erro);
    texto(fonte.norma, 'norma', `${onde}.fonte`, erro);
    texto(fonte.observacao, 'observacao', `${onde}.fonte`, erro);
    if (problemasUrl(fonte.url).length === 0 && !dominioPermitido(fonte.url)) {
      avisos.push(`${rel}: ${onde}: fonte em domínio fora da lista permitida (${new URL(fonte.url).hostname}); confira a lei em site oficial`);
    }
    if (typeof fonte.norma !== 'string' || fonte.norma.trim().length < 5) erro(`${onde}: "fonte.norma" deve citar a lei, ex.: "Lei nº 1.234, de 1º de janeiro de 2000"`);
    for (const problema of problemasUrl(fonte.url)) erro(`${onde}: "fonte.url" ${problema}`);
    if (!VERIFICACOES.has(fonte.verificacao)) erro(`${onde}: "fonte.verificacao" deve ser texto_da_lei, documento_oficial ou secundaria`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fonte.consultado_em)) || Number.isNaN(Date.parse(fonte.consultado_em))) erro(`${onde}: "fonte.consultado_em" deve ser uma data AAAA-MM-DD`);
    if ('observacao' in fonte && typeof fonte.observacao !== 'string') erro(`${onde}: "fonte.observacao" deve ser texto`);
  });
}

for (const a of avisos) console.warn(`Aviso: ${a}`);
if (process.env.GITHUB_ACTIONS) for (const a of avisos) console.log(`::warning::${a}`);

if (erros.length) {
  console.error(`Encontrei ${erros.length} problema(s):\n`);
  for (const e of erros) console.error(`  - ${e}`);
  if (process.env.GITHUB_ACTIONS) for (const e of erros) console.log(`::error::${e}`);
  process.exit(1);
}
console.log(`OK: ${arquivos.length} município(s) e ${estados.length} estado(s) válidos.`);
