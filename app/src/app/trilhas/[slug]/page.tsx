import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icone, Paisagem } from '@/components/Visual';
import { BENEFICIOS, DIFICULDADES } from '@/lib/constantes';
import { lerFiltros, levarAdiante, type Parametros } from '@/lib/filtros';
import { dataLegivel, distancia, duracao, euros, plural } from '@/lib/formato';
import { ofertasVisiveis, trilhaPublica } from '@/lib/regras';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Parametros> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: trilhaPublica((await params).slug)?.nome };
}

export default async function DetalheTrilha({ params, searchParams }: Props) {
  const trilha = trilhaPublica((await params).slug);
  if (!trilha) notFound();
  const { data, pessoas } = lerFiltros(await searchParams);
  const ofertas = ofertasVisiveis({ data, pessoas }, trilha.id);
  const adiante = levarAdiante({ data, pessoas });

  return (
    <div className="largura pagina">
      <Link className="ligacao" href={`/trilhas${adiante}`}>Voltar às trilhas</Link>
      <div className="trilha-capa"><Paisagem semente={trilha.slug} /></div>
      <div>
        <h1>{trilha.nome}</h1>
        <p>{trilha.regiao}</p>
      </div>
      <p>{trilha.descricao}</p>
      <dl className="fatos">
        <div><dt>Distância</dt><dd>{distancia(trilha.distancia_km)}</dd></div>
        <div><dt>Desnível</dt><dd>{trilha.desnivel_m} m</dd></div>
        <div><dt>Dificuldade</dt><dd>{DIFICULDADES[trilha.dificuldade]}</dd></div>
      </dl>

      <div>
        <h2>Compare {plural(ofertas.length, 'oferta', 'ofertas')}</h2>
        {(data || pessoas) && (
          <p>Com vaga{pessoas ? ` para ${plural(pessoas, 'pessoa', 'pessoas')}` : ''}{data ? ` em ${dataLegivel(data)}` : ''}.</p>
        )}
      </div>
      {ofertas.length === 0 && (
        <div className="cartao vazio">
          <p>Nenhuma agência tem vaga para este pedido.</p>
          <Link className="botao botao-claro" href={`/trilhas/${trilha.slug}`}>Ver todas as ofertas</Link>
        </div>
      )}
      <div className="lista">
        {ofertas.map((o, i) => (
          <article key={o.id} className={`cartao oferta${i === 0 && ofertas.length > 1 ? ' oferta-melhor' : ''}`}>
            <div className="oferta-info">
              <h3>{o.agencia}</h3>
              <p>{duracao(o.duracao_min)}, até {plural(o.max_pessoas, 'pessoa', 'pessoas')}. Idiomas: {o.idiomas}.</p>
              <p>Encontro: {o.ponto_encontro}</p>
              <ul className="beneficios">
                {o.beneficios.map((b) => <li key={b}><Icone nome="certo" />{BENEFICIOS[b]}</li>)}
              </ul>
            </div>
            <div className="oferta-preco">
              <p>
                {i === 0 && ofertas.length > 1 && <small>Menor preço</small>}
                <strong>{euros(o.preco_centimos)}</strong>
                <small>por pessoa</small>
              </p>
              <Link className="botao" href={`/reservar/${o.id}${adiante}`} aria-label={`Reservar com ${o.agencia}`}>Reservar</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
