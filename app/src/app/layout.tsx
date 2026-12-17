import '@fontsource-variable/onest';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Navegacao } from '@/components/Navegacao';
import { Marca } from '@/components/Visual';
import { usuarioAtual } from '@/lib/sessao';
import './estilos.css';

export const metadata: Metadata = {
  title: { default: 'World Move | Compare levadas e trilhas', template: '%s | World Move' },
  description: 'Compare passeios em levadas e trilhas de várias agências e reserve o que combina com você.',
};

export const viewport: Viewport = { themeColor: '#ffffff' };

export default async function Layout({ children }: { children: ReactNode }) {
  const usuario = await usuarioAtual();
  return (
    <html lang="pt">
      <body>
        <a className="pular" href="#conteudo">Ir para o conteúdo</a>
        <header className="topo">
          <div className="largura">
            <Link href="/" aria-label="World Move, início"><Marca /></Link>
            <Navegacao perfil={usuario?.perfil} />
          </div>
        </header>
        <main id="conteudo">{children}</main>
        <footer className="rodape">
          <div className="largura">
            <Marca />
            <p>Compare levadas e trilhas de várias agências num só lugar.</p>
            {!usuario && <Link href="/criar-conta?perfil=agencia">Tem uma agência? Publique os seus passeios</Link>}
          </div>
        </footer>
      </body>
    </html>
  );
}
