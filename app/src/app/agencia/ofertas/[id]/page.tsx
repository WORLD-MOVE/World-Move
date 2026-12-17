import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FormularioOferta } from '@/components/FormularioOferta';
import { ofertasDaAgencia, trilhasParaAgencia } from '@/lib/regras';
import { exigirAgencia } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Oferta' };

/** `/agencia/ofertas/nova` cria; `/agencia/ofertas/12` edita. */
export default async function PaginaOferta({ params }: { params: Promise<{ id: string }> }) {
  const agencia = await exigirAgencia();
  const { id } = await params;
  const ofertas = ofertasDaAgencia(agencia.id);
  const oferta = ofertas.find((o) => String(o.id) === id);
  if (id !== 'nova' && !oferta) notFound();

  const usadas = new Set(ofertas.map((o) => o.trilha_id));
  const trilhas = trilhasParaAgencia(agencia.id).filter((t) => !usadas.has(t.id));
  return (
    <div className="estreita pagina">
      <Link className="ligacao" href="/agencia">Voltar ao painel</Link>
      <div>
        <h1>{oferta ? oferta.trilha : 'Nova oferta'}</h1>
        <p>{oferta ? 'Ao salvar, a oferta sai da busca até ser analisada de novo.' : 'A World Move analisa a oferta antes de publicar.'}</p>
      </div>
      <div className="cartao"><FormularioOferta oferta={oferta} trilhas={trilhas} /></div>
    </div>
  );
}
