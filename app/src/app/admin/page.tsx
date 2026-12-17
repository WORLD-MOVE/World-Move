import type { Metadata } from 'next';
import { avaliarAgencia, avaliarOferta } from '@/acoes/negocio';
import { BotaoAcao } from '@/components/Formulario';
import { Etiqueta } from '@/components/Visual';
import { BENEFICIOS, DIFICULDADES, ESTADOS_AGENCIA } from '@/lib/constantes';
import { distancia, duracao, euros, plural } from '@/lib/formato';
import { ofertasEmAnalise, resumo, todasAgencias } from '@/lib/regras';
import { exigirPerfil } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Administração' };

export default async function Admin() {
  await exigirPerfil('admin', '/admin');
  const r = resumo();
  const ofertas = ofertasEmAnalise();
  return (
    <div className="largura pagina">
      <h1>Administração</h1>
      <dl className="numeros">
        <div className="cartao"><dt>Turistas</dt><dd>{r.turistas}</dd></div>
        <div className="cartao"><dt>Agências aprovadas</dt><dd>{r.agencias}</dd></div>
        <div className="cartao"><dt>Ofertas publicadas</dt><dd>{r.ofertas}</dd></div>
        <div className="cartao"><dt>Pedidos de reserva</dt><dd>{r.reservas}</dd></div>
      </dl>

      <h2>Ofertas para analisar</h2>
      {ofertas.length === 0 && <p className="cartao">Nenhuma oferta esperando análise.</p>}
      <div className="lista">
        {ofertas.map((o) => (
          <article key={o.id} className="cartao oferta">
            <div className="oferta-info">
              <h3>{o.trilha}</h3>
              <p>{o.agencia}: {euros(o.preco_centimos)} por pessoa, {duracao(o.duracao_min)}, até {plural(o.max_pessoas, 'pessoa', 'pessoas')}</p>
              <p>Idiomas: {o.idiomas}. Encontro: {o.ponto_encontro}</p>
              <p>Benefícios: {o.beneficios.map((b) => BENEFICIOS[b]).join(', ') || 'nenhum'}</p>
              {!o.trilha_aprovada && (
                <p className="aviso aviso-nota">
                  Trilha nova em {o.regiao}: {distancia(o.distancia_km)}, desnível de {o.desnivel_m} m, {DIFICULDADES[o.dificuldade].toLowerCase()}. {o.descricao}
                </p>
              )}
            </div>
            <div className="acoes">
              <BotaoAcao acao={avaliarOferta} id={o.id} decisao="publicada" botao="Publicar" />
              <BotaoAcao acao={avaliarOferta} id={o.id} decisao="recusada" botao="Recusar" secundario />
            </div>
          </article>
        ))}
      </div>

      <h2>Agências</h2>
      <div className="lista">
        {todasAgencias().map((a) => (
          <article key={a.id} className="cartao oferta">
            <div className="oferta-info">
              <div><Etiqueta estado={a.estado} rotulos={ESTADOS_AGENCIA} /></div>
              <h3>{a.nome}</h3>
              <p>{a.email}, registo {a.registo}, {plural(a.ofertas, 'oferta', 'ofertas')}</p>
              {a.descricao && <p>{a.descricao}</p>}
            </div>
            <div className="acoes">
              {a.estado !== 'aprovada' && <BotaoAcao acao={avaliarAgencia} id={a.id} decisao="aprovada" botao="Aprovar" />}
              {a.estado !== 'suspensa' && <BotaoAcao acao={avaliarAgencia} id={a.id} decisao="suspensa" botao="Suspender" secundario />}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
