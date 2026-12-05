// Confere um link ANTES de abri-lo. Não acessa a rede.
// Uso: node scripts/checar-link.mjs "<url>"
// Saída 0 = pode abrir; 1 = não abrir.
import { problemasUrl, dominioPermitido } from './lib.mjs';

const url = process.argv[2];
const problemas = problemasUrl(url);
if (problemas.length) {
  console.log(`BLOQUEADO: ${problemas.join('; ')}`);
  process.exit(1);
}
const host = new URL(url).hostname;
if (!dominioPermitido(url)) {
  console.log(`NÃO ABRIR: domínio ${host} fora da lista permitida. Procure a lei de forma independente em site oficial.`);
  process.exit(1);
}
console.log(`OK: ${host}`);
