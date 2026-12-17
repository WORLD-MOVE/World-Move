import type { Metadata } from 'next';
import Link from 'next/link';
import { sair, salvarPerfil, trocarSenha } from '@/acoes/conta';
import { Formulario } from '@/components/Formulario';
import { exigirPerfil } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Minha conta' };

const ATALHOS = {
  turista: ['/reservas', 'Ver minhas reservas'],
  agencia: ['/agencia', 'Abrir o painel da agência'],
  admin: ['/admin', 'Abrir o painel de administração'],
} as const;

export default async function Conta() {
  const u = await exigirPerfil();
  const [href, rotulo] = ATALHOS[u.perfil];
  return (
    <div className="estreita pagina">
      <div>
        <h1>Olá, {u.nome}</h1>
        <p>{u.email}</p>
      </div>
      <Link className="botao" href={href}>{rotulo}</Link>
      <section className="cartao formulario">
        <h2>Seus dados</h2>
        <Formulario acao={salvarPerfil} botao="Salvar dados">
          <label>Nome<input name="nome" required maxLength={120} defaultValue={u.nome} autoComplete="name" /></label>
          <label>Telefone<input name="telefone" type="tel" maxLength={30} defaultValue={u.telefone} autoComplete="tel" /></label>
        </Formulario>
      </section>
      <section className="cartao formulario">
        <h2>Trocar senha</h2>
        <Formulario acao={trocarSenha} botao="Trocar senha">
          <label>Senha atual<input name="atual" type="password" required autoComplete="current-password" /></label>
          <label>Nova senha<input name="nova" type="password" required minLength={8} autoComplete="new-password" /></label>
        </Formulario>
      </section>
      <form action={sair}><button className="botao botao-claro">Sair da conta</button></form>
    </div>
  );
}
