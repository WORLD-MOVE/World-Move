'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Perfil } from '@/lib/constantes';
import { Icone, type NomeIcone } from './Visual';

type Item = [href: string, rotulo: string, icone: NomeIcone];

const DO_PERFIL: Record<Perfil, Item> = {
  turista: ['/reservas', 'Reservas', 'agenda'],
  agencia: ['/agencia', 'Painel', 'painel'],
  admin: ['/admin', 'Painel', 'painel'],
};

/** Menu do topo no computador e barra inferior no celular. */
export function Navegacao({ perfil }: { perfil?: Perfil }) {
  const caminho = usePathname();
  const itens: Item[] = [
    ['/', 'Início', 'inicio'],
    ['/trilhas', 'Trilhas', 'busca'],
    ...(perfil ? [DO_PERFIL[perfil]] : []),
    perfil ? ['/conta', 'Conta', 'conta'] : ['/entrar', 'Entrar', 'conta'],
  ];
  return (
    <nav className="navegacao" aria-label="Principal">
      {itens.map(([href, rotulo, icone]) => {
        const ativo = href === '/' ? caminho === '/' : caminho.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={ativo ? 'page' : undefined}>
            <Icone nome={icone} />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
