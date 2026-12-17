import type { Estado } from '@/lib/campos';
import { ErroRegra } from '@/lib/regras';

/** Transforma os erros esperados em mensagem na tela. Os inesperados seguem para o registro de erros. */
export async function protegido(fn: () => Promise<string | void> | string | void): Promise<Estado> {
  try {
    const ok = await fn();
    return ok ? { ok } : {};
  } catch (erro) {
    if (erro instanceof ErroRegra) return { erro: erro.message };
    throw erro;
  }
}
