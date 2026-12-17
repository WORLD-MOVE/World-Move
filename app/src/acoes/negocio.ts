'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { lerOferta, lerTrilha, numero, texto, type Estado } from '@/lib/campos';
import * as regras from '@/lib/regras';
import { exigirAgencia, exigirPerfil } from '@/lib/sessao';
import { protegido } from './protegido';

const id = (form: FormData) => numero(form, 'id', 'Identificador', 1, Number.MAX_SAFE_INTEGER);

/* Turista */

export async function reservar(_: Estado, form: FormData): Promise<Estado> {
  const turista = await exigirPerfil('turista');
  const erro = await protegido(() => {
    regras.criarReserva(turista.id, {
      ofertaId: id(form),
      data: texto(form, 'data', 'Data', 10),
      pessoas: numero(form, 'pessoas', 'Pessoas', 1, 100),
      nota: texto(form, 'nota', 'Mensagem', 500, false),
    });
  });
  if (erro.erro) return erro;
  redirect('/reservas?enviado=1');
}

export async function cancelar(_: Estado, form: FormData): Promise<Estado> {
  const turista = await exigirPerfil('turista');
  return protegido(() => {
    regras.cancelarReserva(turista.id, id(form));
    revalidatePath('/reservas');
  });
}

/* Agência */

export async function salvarOferta(_: Estado, form: FormData): Promise<Estado> {
  const agencia = await exigirAgencia();
  const erro = await protegido(() => {
    const dados = lerOferta(form);
    if (form.get('id')) return regras.editarOferta(agencia.id, id(form), dados);
    const trilha = form.get('trilha') === 'nova'
      ? lerTrilha(form)
      : numero(form, 'trilha', 'Trilha', 1, Number.MAX_SAFE_INTEGER);
    regras.criarOferta(agencia, trilha, dados);
  });
  if (erro.erro) return erro;
  redirect('/agencia?enviada=1');
}

export async function pausarOferta(_: Estado, form: FormData): Promise<Estado> {
  const agencia = await exigirAgencia();
  return protegido(() => {
    regras.alternarPausa(agencia.id, id(form));
    revalidatePath('/agencia');
  });
}

export async function responderReserva(_: Estado, form: FormData): Promise<Estado> {
  const agencia = await exigirAgencia();
  return protegido(() => {
    regras.decidirReserva(agencia, id(form), form.get('decisao') === 'confirmada' ? 'confirmada' : 'recusada');
    revalidatePath('/agencia');
  });
}

/* Administração */

export async function avaliarAgencia(_: Estado, form: FormData): Promise<Estado> {
  await exigirPerfil('admin');
  return protegido(() => {
    regras.mudarEstadoAgencia(id(form), form.get('decisao') === 'aprovada' ? 'aprovada' : 'suspensa');
    revalidatePath('/admin');
  });
}

export async function avaliarOferta(_: Estado, form: FormData): Promise<Estado> {
  await exigirPerfil('admin');
  return protegido(() => {
    regras.decidirOferta(id(form), form.get('decisao') === 'publicada');
    revalidatePath('/admin');
  });
}
