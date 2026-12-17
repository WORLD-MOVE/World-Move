import type { Metadata } from 'next';
import Link from 'next/link';
import { cancelar } from '@/acoes/negocio';
import { BotaoAcao } from '@/components/Formulario';
import { Etiqueta } from '@/components/Visual';
import { ESTADOS_RESERVA } from '@/lib/constantes';
import type { Parametros } from '@/lib/filtros';
import { dataLegivel, euros, hoje, plural } from '@/lib/formato';
import { reservasDoTurista } from '@/lib/regras';
import { exigirPerfil } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Minhas reservas' };

export default async function Reservas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const turista = await exigirPerfil('turista', '/reservas');
  const reservas = reservasDoTurista(turista.id);
  return (
    <div className="largura pagina">
      <h1>Minhas reservas</h1>
      {(await searchParams).enviado && <p className="aviso aviso-ok" role="status">Pedido enviado. A agência vai responder aqui.</p>}
      {reservas.length === 0 && (
        <div className="cartao vazio">
          <p>Você ainda não pediu nenhuma reserva.</p>
          <Link className="botao" href="/trilhas">Encontrar uma trilha</Link>
        </div>
      )}
      <div className="lista">
        {reservas.map((r) => (
          <article key={r.id} className="cartao oferta">
            <div className="oferta-info">
              <div><Etiqueta estado={r.estado} rotulos={ESTADOS_RESERVA} /></div>
              <h3><Link href={`/trilhas/${r.slug}`}>{r.trilha}</Link></h3>
              <p>{dataLegivel(r.data)}, {plural(r.pessoas, 'pessoa', 'pessoas')}, com {r.agencia}</p>
              <p>Encontro: {r.ponto_encontro}</p>
            </div>
            <div className="oferta-preco">
              <p><small>Total</small><strong>{euros(r.total_centimos)}</strong></p>
              {(r.estado === 'pendente' || r.estado === 'confirmada') && r.data >= hoje() && (
                <BotaoAcao acao={cancelar} id={r.id} botao="Cancelar reserva" secundario />
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
