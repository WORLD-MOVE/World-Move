'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { email, senha, texto, type Estado } from '@/lib/campos';
import { executar, um } from '@/lib/db';
import { criarConta, ErroRegra } from '@/lib/regras';
import { conferirSenha, gerarHash } from '@/lib/senha';
import { encerrarSessao, exigirPerfil, iniciarSessao } from '@/lib/sessao';
import { protegido } from './protegido';

const LIMITE = 5;
const BLOQUEIO_MS = 15 * 60 * 1000;
const tentativas = new Map<string, { falhas: number; ate: number }>();

function registrarFalha(endereco: string): void {
  const agora = Date.now();
  for (const [chave, t] of tentativas) if (t.ate < agora) tentativas.delete(chave);
  tentativas.set(endereco, { falhas: (tentativas.get(endereco)?.falhas ?? 0) + 1, ate: agora + BLOQUEIO_MS });
}

function bloqueado(endereco: string): boolean {
  const t = tentativas.get(endereco);
  return !!t && t.ate > Date.now() && t.falhas >= LIMITE;
}

/** Aceita só caminhos internos, para o login não servir de atalho para outros sites. */
function destinoSeguro(valor: FormDataEntryValue | null): string {
  return typeof valor === 'string' && /^\/(?![/\\])[^\\\s]*$/.test(valor) ? valor : '/conta';
}

let hashFicticio: Promise<string> | undefined;

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const erro = await protegido(async () => {
    const endereco = email(form);
    const informada = String(form.get('senha') ?? '').slice(0, 200);
    if (bloqueado(endereco)) throw new ErroRegra('Muitas tentativas. Aguarde 15 minutos e tente de novo.');

    const usuario = um<{ id: number; senha_hash: string }>('SELECT id, senha_hash FROM usuarios WHERE email = ?', endereco);
    // Calcula um hash mesmo sem usuário: o tempo de resposta não revela quem tem conta.
    const hash = usuario?.senha_hash ?? (await (hashFicticio ??= gerarHash('sem-conta')));
    const correta = await conferirSenha(informada, hash);
    if (!usuario || !correta) {
      registrarFalha(endereco);
      throw new ErroRegra('E-mail ou senha incorretos.');
    }
    tentativas.delete(endereco);
    await iniciarSessao(usuario.id);
  });
  if (erro.erro) return erro;
  redirect(destinoSeguro(form.get('proximo')));
}

export async function cadastrar(_: Estado, form: FormData): Promise<Estado> {
  const perfil = form.get('perfil') === 'agencia' ? 'agencia' : 'turista';
  const erro = await protegido(async () => {
    const dados = {
      nome: texto(form, 'nome', 'Nome'),
      email: email(form),
      telefone: texto(form, 'telefone', 'Telefone', 30, false),
      perfil,
      agencia: perfil === 'agencia'
        ? {
            nome: texto(form, 'agenciaNome', 'Nome da agência'),
            registo: texto(form, 'registo', 'Número de registo', 40),
            descricao: texto(form, 'agenciaDescricao', 'Sobre a agência', 500, false),
          }
        : undefined,
    } as const;
    const senhaHash = await gerarHash(senha(form));
    await iniciarSessao(criarConta({ ...dados, senhaHash }));
  });
  if (erro.erro) return erro;
  redirect(perfil === 'agencia' ? '/agencia' : destinoSeguro(form.get('proximo')));
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect('/');
}

export async function salvarPerfil(_: Estado, form: FormData): Promise<Estado> {
  const usuario = await exigirPerfil();
  return protegido(() => {
    executar(
      'UPDATE usuarios SET nome = ?, telefone = ? WHERE id = ?',
      texto(form, 'nome', 'Nome'), texto(form, 'telefone', 'Telefone', 30, false), usuario.id,
    );
    revalidatePath('/', 'layout');
    return 'Dados salvos.';
  });
}

export async function trocarSenha(_: Estado, form: FormData): Promise<Estado> {
  const usuario = await exigirPerfil();
  return protegido(async () => {
    const { senha_hash } = um<{ senha_hash: string }>('SELECT senha_hash FROM usuarios WHERE id = ?', usuario.id)!;
    if (!(await conferirSenha(String(form.get('atual') ?? '').slice(0, 200), senha_hash))) {
      throw new ErroRegra('A senha atual está incorreta.');
    }
    executar('UPDATE usuarios SET senha_hash = ? WHERE id = ?', await gerarHash(senha(form, 'nova')), usuario.id);
    // Encerra as sessões abertas em outros aparelhos e renova a atual.
    executar('DELETE FROM sessoes WHERE usuario_id = ?', usuario.id);
    await iniciarSessao(usuario.id);
    return 'Senha alterada.';
  });
}
