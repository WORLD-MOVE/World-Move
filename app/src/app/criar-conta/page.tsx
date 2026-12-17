import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cadastrar } from '@/acoes/conta';
import { Formulario } from '@/components/Formulario';
import { EscolhaPerfil } from '@/components/Interativos';
import type { Parametros } from '@/lib/filtros';
import { usuarioAtual } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Criar conta' };

export default async function CriarConta({ searchParams }: { searchParams: Promise<Parametros> }) {
  if (await usuarioAtual()) redirect('/conta');
  const { perfil, proximo } = await searchParams;
  return (
    <div className="estreita pagina">
      <h1>Criar conta</h1>
      <div className="cartao">
        <Formulario acao={cadastrar} botao="Criar conta">
          <input type="hidden" name="proximo" value={String(proximo ?? '')} />
          <EscolhaPerfil inicial={perfil === 'agencia' ? 'agencia' : 'turista'} />
          <label>Seu nome<input name="nome" required maxLength={120} autoComplete="name" /></label>
          <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
          <label>Telefone (opcional)<input name="telefone" type="tel" maxLength={30} autoComplete="tel" /></label>
          <label>Senha, com 8 caracteres ou mais<input name="senha" type="password" required minLength={8} autoComplete="new-password" /></label>
        </Formulario>
      </div>
      <p>Já tem conta? <Link className="ligacao" href="/entrar">Entrar</Link></p>
    </div>
  );
}
