import type { Metadata } from 'next';
import Link from 'next/link';
import { CartaoTrilha } from '@/components/Visual';
import { BENEFICIOS, DIFICULDADES, ORDENS, type Beneficio } from '@/lib/constantes';
import { lerFiltros, levarAdiante, type Parametros } from '@/lib/filtros';
import { hoje, plural } from '@/lib/formato';
import { buscarTrilhas, regioes } from '@/lib/regras';

export const metadata: Metadata = { title: 'Trilhas' };

export default async function Trilhas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const f = lerFiltros(await searchParams);
  const trilhas = buscarTrilhas(f);
  return (
    <div className="largura pagina">
      <div>
        <h1>Compare levadas e trilhas</h1>
        <p>{plural(trilhas.length, 'trilha encontrada', 'trilhas encontradas')}</p>
      </div>
      <div className="busca">
        {/* A chave recria os campos quando os filtros mudam pelo endereço. */}
        <details className="filtros cartao" key={JSON.stringify(f)}>
          <summary>Filtrar e ordenar</summary>
          <form className="formulario">
            <label>Trilha ou região<input name="q" type="search" defaultValue={f.q} /></label>
            <div className="colunas">
              <label>Data<input name="data" type="date" min={hoje()} defaultValue={f.data} /></label>
              <label>Pessoas<input name="pessoas" type="number" min={1} max={100} defaultValue={f.pessoas} /></label>
            </div>
            <label>
              Região
              <select name="regiao" defaultValue={f.regiao ?? ''}>
                <option value="">Todas</option>
                {regioes().map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label>
              Dificuldade
              <select name="dificuldade" defaultValue={f.dificuldade ?? ''}>
                <option value="">Todas</option>
                {Object.entries(DIFICULDADES).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </label>
            <label>Preço máximo por pessoa (€)<input name="precoMax" type="number" min={1} max={10000} defaultValue={f.precoMax} /></label>
            <fieldset className="opcoes">
              <legend>Benefícios</legend>
              {Object.entries(BENEFICIOS).map(([v, r]) => (
                <label key={v}>
                  <input type="checkbox" name="beneficios" value={v} defaultChecked={f.beneficios?.includes(v as Beneficio)} />
                  {r}
                </label>
              ))}
            </fieldset>
            <label>
              Ordenar por
              <select name="ordem" defaultValue={f.ordem ?? 'preco'}>
                {Object.entries(ORDENS).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </label>
            <button className="botao">Aplicar</button>
            <Link className="ligacao" href="/trilhas">Limpar filtros</Link>
          </form>
        </details>
        {trilhas.length > 0 ? (
          <div className="grade">
            {trilhas.map((t) => <CartaoTrilha key={t.id} trilha={t} parametros={levarAdiante(f)} />)}
          </div>
        ) : (
          <div className="cartao vazio">
            <h2>Nenhuma trilha com estes filtros</h2>
            <p>Tente outra data, um preço maior ou menos benefícios.</p>
            <Link className="botao botao-claro" href="/trilhas">Limpar filtros</Link>
          </div>
        )}
      </div>
    </div>
  );
}
