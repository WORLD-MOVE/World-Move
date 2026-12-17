import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Perfil } from './constantes.ts';
import { executar, um } from './db.ts';
import { agenciaDoUsuario, type Agencia, type Usuario } from './regras.ts';

const COOKIE = 'wm_sessao';
const DURACAO_S = 60 * 60 * 24 * 14;

// No banco fica só o hash: quem ler a tabela não consegue usar as sessões.
const resumir = (token: string) => createHash('sha256').update(token).digest('hex');

export async function iniciarSessao(usuarioId: number): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  executar('DELETE FROM sessoes WHERE expira_em < ?', Date.now());
  executar(
    'INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES (?, ?, ?)',
    resumir(token), usuarioId, Date.now() + DURACAO_S * 1000,
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_S,
  });
}

export async function encerrarSessao(): Promise<void> {
  const loja = await cookies();
  const token = loja.get(COOKIE)?.value;
  if (token) executar('DELETE FROM sessoes WHERE token_hash = ?', resumir(token));
  loja.delete(COOKIE);
}

export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return (
    um<Usuario>(
      `SELECT u.id, u.nome, u.email, u.telefone, u.perfil FROM sessoes s
       JOIN usuarios u ON u.id = s.usuario_id WHERE s.token_hash = ? AND s.expira_em > ?`,
      resumir(token), Date.now(),
    ) ?? null
  );
});

/** Garante o login (e o perfil, se indicado). Usar em toda página e ação protegida. */
export async function exigirPerfil(perfil?: Perfil, destino = '/conta'): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect(`/entrar?proximo=${encodeURIComponent(destino)}`);
  if (perfil && usuario.perfil !== perfil) redirect('/conta');
  return usuario;
}

export async function exigirAgencia(): Promise<Agencia> {
  const usuario = await exigirPerfil('agencia', '/agencia');
  const agencia = agenciaDoUsuario(usuario.id);
  if (!agencia) redirect('/conta');
  return agencia;
}
