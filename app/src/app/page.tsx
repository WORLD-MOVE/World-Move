import Link from 'next/link';
import { CartaoTrilha, Paisagem } from '@/components/Visual';
import { hoje } from '@/lib/formato';
import { buscarTrilhas } from '@/lib/regras';

export default function Inicio() {
  const destaques = buscarTrilhas({ ordem: 'ofertas' }).slice(0, 4);
  return (
    <>
      <section className="capa">
        <Paisagem semente="world-move-inicio" />
        <div className="largura">
          <div>
            <h1>Encontre a sua próxima levada</h1>
            <p>Compare preços e benefícios de várias agências para a mesma trilha e peça a sua reserva.</p>
          </div>
          <form action="/trilhas" className="formulario">
            <label>Trilha ou região<input name="q" type="search" placeholder="Ex.: 25 Fontes ou Santana" /></label>
            <div className="colunas">
              <label>Data<input name="data" type="date" min={hoje()} /></label>
              <label>Pessoas<input name="pessoas" type="number" min={1} max={100} defaultValue={2} /></label>
            </div>
            <button className="botao">Comparar passeios</button>
          </form>
        </div>
      </section>
      <section className="largura pagina">
        <div className="titulo-linha">
          <h2>Trilhas com mais opções</h2>
          <Link className="ligacao" href="/trilhas">Ver todas</Link>
        </div>
        {destaques.length > 0
          ? <div className="grade">{destaques.map((t) => <CartaoTrilha key={t.id} trilha={t} />)}</div>
          : <div className="cartao vazio"><p>Ainda não há passeios publicados.</p></div>}
      </section>
    </>
  );
}
