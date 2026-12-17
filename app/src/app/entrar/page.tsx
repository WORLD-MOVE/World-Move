import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { entrar } from '@/acoes/conta';
import { Formulario } from '@/components/Formulario';
import type { Parametros } from '@/lib/filtros';
import { usuarioAtual } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Entrar' };

export default async function Entrar({ searchParams }: { searchParams: Promise<Parametros> }) {
  if (await usuarioAtual()) redirect('/conta');
  const proximo = String((await searchParams).proximo ?? '');
  return (
    <div className="estreita pagina">
      <h1>Entrar na World Move</h1>
      <div className="cartao">
        <Formulario acao={entrar} botao="Entrar">
          <input type="hidden" name="proximo" value={proximo} />
          <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
          <label>Senha<input name="senha" type="password" required autoComplete="current-password" /></label>
        </Formulario>
      </div>
      <p>
        Ainda não tem conta?{' '}
        <Link className="ligacao" href={`/criar-conta${proximo ? `?proximo=${encodeURIComponent(proximo)}` : ''}`}>Criar conta</Link>
      </p>
    </div>
  );
}
