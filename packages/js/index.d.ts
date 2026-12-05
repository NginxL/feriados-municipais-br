export type DataEntrada = Date | string;

export interface Fonte {
  /** Lei ou norma que institui o feriado. */
  norma: string;
  url?: string;
  verificacao?: 'texto_da_lei' | 'documento_oficial' | 'secundaria';
  consultado_em?: string;
  observacao?: string;
}

export interface Feriado {
  /** AAAA-MM-DD */
  data: string;
  nome: string;
  esfera: 'nacional' | 'estadual' | 'municipal';
  fonte: Fonte;
}

export interface FeriadoCadastrado {
  nome: string;
  data?: string;
  pascoa?: number;
  desde?: number;
  ate?: number;
  fonte: Required<Pick<Fonte, 'norma' | 'url' | 'verificacao' | 'consultado_em'>> & Pick<Fonte, 'observacao'>;
}

export interface Municipio {
  ibge: number;
  municipio: string;
  uf: string;
  feriados: FeriadoCadastrado[];
}

export function pascoa(ano: number): string;
export function municipio(ibge: number | string): Municipio | null;
export function municipiosDisponiveis(): Array<Pick<Municipio, 'ibge' | 'municipio' | 'uf'>>;
export function feriadosNacionais(ano: number): Feriado[];
export function estadosDisponiveis(): string[];
export function feriadosEstaduais(uf: string, ano: number): Feriado[];
export function feriadosMunicipais(ibge: number | string, ano: number): Feriado[];
export function feriados(ibge: number | string, ano: number): Feriado[];
export function ehFeriado(data: DataEntrada, ibge: number | string): boolean;
export function ehDiaUtil(data: DataEntrada, ibge: number | string): boolean;
export function diasUteis(inicio: DataEntrada, fim: DataEntrada, ibge: number | string): number;
export function somarDiasUteis(data: DataEntrada, n: number, ibge: number | string): string;
export const versaoDados: string;
