import { BENEFICIOS, DIFICULDADES, eChave, ORDENS, type Beneficio } from './constantes.ts';
import { eData, hoje } from './formato.ts';
import type { Filtros } from './regras.ts';

export type Parametros = Record<string, string | string[] | undefined>;

const primeiro = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function inteiro(v: string | string[] | undefined, max: number): number | undefined {
  const n = Number(primeiro(v));
  return Number.isInteger(n) && n > 0 && n <= max ? n : undefined;
}

/** Lê os filtros do endereço da página e ignora o que for inválido. */
export function lerFiltros(p: Parametros): Filtros {
  const data = primeiro(p.data);
  const dificuldade = primeiro(p.dificuldade);
  const ordem = primeiro(p.ordem);
  return {
    q: primeiro(p.q)?.slice(0, 80),
    regiao: primeiro(p.regiao),
    dificuldade: eChave(DIFICULDADES, dificuldade) ? dificuldade : undefined,
    precoMax: inteiro(p.precoMax, 10000),
    beneficios: [p.beneficios ?? []].flat().filter((b): b is Beneficio => eChave(BENEFICIOS, b)),
    pessoas: inteiro(p.pessoas, 100),
    data: data && eData(data) && data >= hoje() ? data : undefined,
    ordem: eChave(ORDENS, ordem) ? ordem : undefined,
  };
}

/** Data e pessoas acompanham o turista da busca até a reserva. */
export function levarAdiante(f: Filtros): string {
  const p = new URLSearchParams();
  if (f.data) p.set('data', f.data);
  if (f.pessoas) p.set('pessoas', String(f.pessoas));
  return p.size ? `?${p}` : '';
}
