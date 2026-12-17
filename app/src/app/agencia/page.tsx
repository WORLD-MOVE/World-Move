import type { Metadata } from 'next';
import Link from 'next/link';
import { pausarOferta, responderReserva } from '@/acoes/negocio';
import { BotaoAcao } from '@/components/Formulario';
import { Etiqueta } from '@/components/Visual';
import { ESTADOS_AGENCIA, ESTADOS_OFERTA, ESTADOS_RESERVA } from '@/lib/constantes';
import type { Parametros } from '@/lib/filtros';
import { dataLegivel, euros, plural } from '@/lib/formato';
import { ofertasDaAgencia, reservasDaAgencia } from '@/lib/regras';
import { exigirAgencia } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Painel da agência' };

export default async function PainelAgencia({ searchParams }: { searchParams: Promise<Parametros> }) {
  const agencia = await exigirAgencia();
  const reservas = reservasDaAgencia(agencia.id);
  const ofertas = ofertasDaAgencia(agencia.id);
  return (
    <div className="largura pagina">
      <div className="titulo-linha">
        <div>
          <h1>{agencia.nome}</h1>
          <Etiqueta estado={agencia.estado} rotulos={ESTADOS_AGENCIA} />
        </div>
        {agencia.estado !== 'suspensa' && <Link className="botao" href="/agencia/ofertas/nova">Nova oferta</Link>}
      </div>
      {(await searchParams).enviada && <p className="aviso aviso-ok" role="status">Oferta enviada. Ela aparece para os turistas depois da análise.</p>}
      {agencia.estado === 'pendente' && <p className="aviso aviso-nota">A World Move está analisando a sua agência. Você já pode cadastrar ofertas.</p>}
      {agencia.estado === 'suspensa' && <p className="aviso aviso-erro">A sua agência está suspensa e as ofertas não aparecem na busca.</p>}

      <h2>Pedidos de reserva</h2>
      {reservas.length === 0 && <p className="cartao">Nenhum pedido até agora.</p>}
      <div className="lista">
        {reservas.map((r) => (
          <article key={r.id} className="cartao oferta">
            <div className="oferta-info">
              <div><Etiqueta estado={r.estado} rotulos={ESTADOS_RESERVA} /></div>
              <h3>{r.trilha}</h3>
              <p>{dataLegivel(r.data)}, {plural(r.pessoas, 'pessoa', 'pessoas')}, {euros(r.total_centimos)}</p>
              <p>{r.turista}, <a className="ligacao" href={`mailto:${r.email}`}>{r.email}</a>{r.telefone && `, ${r.telefone}`}</p>
              {r.nota && <p>Mensagem: {r.nota}</p>}
            </div>
            {r.estado === 'pendente' && agencia.estado === 'aprovada' && (
              <div className="acoes">
                <BotaoAcao acao={responderReserva} id={r.id} decisao="confirmada" botao="Confirmar" />
                <BotaoAcao acao={responderReserva} id={r.id} decisao="recusada" botao="Recusar" secundario />
              </div>
            )}
          </article>
        ))}
      </div>

      <h2>Suas ofertas</h2>
      {ofertas.length === 0 && <p className="cartao">Cadastre a sua primeira oferta para aparecer na busca.</p>}
      <div className="lista">
        {ofertas.map((o) => (
          <article key={o.id} className="cartao oferta">
            <div className="oferta-info">
              <div><Etiqueta estado={o.estado} rotulos={ESTADOS_OFERTA} /></div>
              <h3>{o.trilha}</h3>
              <p>{euros(o.preco_centimos)} por pessoa, até {plural(o.max_pessoas, 'pessoa', 'pessoas')}</p>
            </div>
            <div className="acoes">
              {(o.estado === 'publicada' || o.estado === 'pausada') && (
                <BotaoAcao acao={pausarOferta} id={o.id} botao={o.estado === 'publicada' ? 'Pausar' : 'Retomar'} secundario />
              )}
              <Link className="botao botao-claro botao-pequeno" href={`/agencia/ofertas/${o.id}`}>Editar</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
