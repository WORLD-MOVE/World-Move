import Link from 'next/link';
import { DIFICULDADES } from '@/lib/constantes';
import { distancia, euros, plural } from '@/lib/formato';
import type { ResultadoBusca } from '@/lib/regras';

const ICONES = {
  busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4',
  inicio: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  trilha: 'M3 19l6-11 4 7 2-3 6 7z',
  agenda: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  conta: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c1-5 4-6 8-6s7 1 8 6',
  painel: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  local: 'M12 21c5-6 7-8 7-11a7 7 0 1 0-14 0c0 3 2 5 7 11ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  subida: 'M4 18l7-9 3 4 6-8M20 5v5M20 5h-5',
  certo: 'M5 12l5 5 9-10',
} as const;
export type NomeIcone = keyof typeof ICONES;

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[nome]} />
    </svg>
  );
}

export function Marca() {
  return (
    <span className="marca">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#fd4621" />
        <path d="M4.5 23.5 13.5 9l5.7 9.2 2.6-3.8 5.7 9.1zM4.5 26.5h23" fill="#fff" stroke="#fff" strokeWidth="1" />
      </svg>
      World Move
    </span>
  );
}

const PALETAS = [
  ['#fbd9b5', '#f7a072', '#7d9a8c', '#3f6b5e', '#1b3f3a'],
  ['#d9ecee', '#a5cdd0', '#6fa39a', '#37705f', '#143f36'],
  ['#fde2cf', '#f2b79a', '#a98a9a', '#5c5f7c', '#262f4a'],
  ['#e3efd6', '#b9d6a7', '#7dab74', '#417a4e', '#1a4530'],
];

/** Ilustração provisória, sempre igual para a mesma trilha, até existirem fotos reais. */
export function Paisagem({ semente }: { semente: string }) {
  let estado = 2166136261;
  for (const c of semente) estado = Math.imul(estado ^ c.charCodeAt(0), 16777619) >>> 0;
  const sorteio = () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 2 ** 32;
  };
  const [ceu, sol, longe, meio, perto] = PALETAS[Math.floor(sorteio() * PALETAS.length)];
  const serra = (topo: number, altura: number, passos: number) => {
    const pontos = Array.from({ length: passos + 1 }, (_, i) =>
      `${Math.round((i * 400) / passos)},${Math.round(topo + (i % 2 ? 0 : altura) * (0.5 + sorteio() / 2) + sorteio() * 12)}`);
    return `M0,260 L${pontos.join(' L')} L400,260 Z`;
  };
  return (
    <svg className="paisagem" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="260" fill={ceu} />
      <circle cx={Math.round(80 + sorteio() * 240)} cy="70" r="30" fill={sol} />
      <path d={serra(70, 75, 6)} fill={longe} />
      <path d={serra(120, 60, 8)} fill={meio} />
      <path d={serra(175, 35, 5)} fill={perto} />
      <path d="M-5 245 C90 205 150 258 240 226 S360 214 405 232" stroke={ceu} strokeWidth="5" fill="none" opacity=".85" />
    </svg>
  );
}

export function CartaoTrilha({ trilha, parametros = '' }: { trilha: ResultadoBusca; parametros?: string }) {
  const [melhor] = trilha.ofertas;
  return (
    <article className="cartao cartao-trilha">
      <div className="cartao-imagem">
        <Paisagem semente={trilha.slug} />
        <span className={`selo selo-${trilha.dificuldade}`}>{DIFICULDADES[trilha.dificuldade]}</span>
      </div>
      <div className="cartao-corpo">
        <h3><Link href={`/trilhas/${trilha.slug}${parametros}`}>{trilha.nome}</Link></h3>
        <p className="dados">
          <span><Icone nome="local" />{trilha.regiao}</span>
          <span><Icone nome="trilha" />{distancia(trilha.distancia_km)}</span>
          <span><Icone nome="subida" />{trilha.desnivel_m} m</span>
        </p>
        <div className="cartao-preco">
          <p>
            <small>a partir de</small>
            <strong>{euros(melhor.preco_centimos)}</strong>
            <small>por pessoa</small>
          </p>
          <span className="comparar">{plural(trilha.ofertas.length, 'oferta', 'ofertas')}</span>
        </div>
      </div>
    </article>
  );
}

export function Etiqueta({ estado, rotulos }: { estado: string; rotulos: Record<string, string> }) {
  return <span className={`etiqueta etiqueta-${estado}`}>{rotulos[estado]}</span>;
}
