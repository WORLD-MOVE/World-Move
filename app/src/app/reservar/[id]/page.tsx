import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { reservar } from '@/acoes/negocio';
import { Formulario } from '@/components/Formulario';
import { PessoasETotal } from '@/components/Interativos';
import { lerFiltros, levarAdiante, type Parametros } from '@/lib/filtros';
import { hoje } from '@/lib/formato';
import { ofertaPublica } from '@/lib/regras';
import { usuarioAtual } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Reservar' };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Parametros> };

export default async function Reservar({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const oferta = Number.isSafeInteger(id) ? ofertaPublica(id) : undefined;
  if (!oferta) notFound();
  const usuario = await usuarioAtual();
  const { data, pessoas } = lerFiltros(await searchParams);
  const adiante = levarAdiante({ data, pessoas });
  const proximo = encodeURIComponent(`/reservar/${oferta.id}${adiante}`);

  return (
    <div className="estreita pagina">
      <Link className="ligacao" href={`/trilhas/${oferta.trilha.slug}${adiante}`}>Voltar às ofertas</Link>
      <div>
        <h1>{oferta.trilha.nome}</h1>
        <p>Com {oferta.agencia}. Encontro: {oferta.ponto_encontro}.</p>
      </div>
      <div className="cartao">
        {!usuario && (
          <div className="formulario">
            <p>Entre ou crie uma conta para pedir a reserva. A sua escolha fica guardada.</p>
            <Link className="botao" href={`/entrar?proximo=${proximo}`}>Entrar</Link>
            <Link className="botao botao-claro" href={`/criar-conta?proximo=${proximo}`}>Criar conta</Link>
          </div>
        )}
        {usuario && usuario.perfil !== 'turista' && <p>Só contas de turista podem reservar passeios.</p>}
        {usuario?.perfil === 'turista' && (
          <Formulario acao={reservar} botao="Pedir reserva">
            <input type="hidden" name="id" value={oferta.id} />
            <label>Data<input name="data" type="date" required min={hoje()} defaultValue={data} /></label>
            <PessoasETotal
              precoCentimos={oferta.preco_centimos}
              max={oferta.max_pessoas}
              inicial={Math.min(pessoas ?? 1, oferta.max_pessoas)}
            />
            <label>Mensagem para a agência (opcional)<textarea name="nota" rows={3} maxLength={500} /></label>
            <p>A agência confirma o pedido. Nenhum valor é cobrado agora.</p>
          </Formulario>
        )}
      </div>
    </div>
  );
}
