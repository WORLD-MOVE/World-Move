'use client';

import { startTransition, useActionState, type FormEvent, type ReactNode } from 'react';
import type { Estado } from '@/lib/campos';

type Props = {
  acao: (estado: Estado, form: FormData) => Promise<Estado>;
  botao: string;
  children?: ReactNode;
  className?: string;
  classeBotao?: string;
};

export function Formulario({ acao, botao, children, className = 'formulario', classeBotao = 'botao' }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});

  // O React limpa o formulário depois de uma action; enviando assim, o que foi digitado continua na tela.
  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    startTransition(() => enviar(dados));
  }

  return (
    <form action={enviar} onSubmit={aoEnviar} className={className}>
      {children}
      {estado.erro && <p className="aviso aviso-erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso aviso-ok" role="status">{estado.ok}</p>}
      <button className={classeBotao} disabled={enviando}>{enviando ? 'Aguarde…' : botao}</button>
    </form>
  );
}

/** Botão único que envia um identificador e, se houver, uma decisão. */
export function BotaoAcao({ acao, id, decisao, botao, secundario }: {
  acao: Props['acao']; id: number; decisao?: string; botao: string; secundario?: boolean;
}) {
  return (
    <Formulario acao={acao} botao={botao} className="acao" classeBotao={`botao botao-pequeno${secundario ? ' botao-claro' : ''}`}>
      <input type="hidden" name="id" value={id} />
      {decisao && <input type="hidden" name="decisao" value={decisao} />}
    </Formulario>
  );
}
