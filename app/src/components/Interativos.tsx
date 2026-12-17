'use client';

import { useState } from 'react';
import { DIFICULDADES } from '@/lib/constantes';
import { euros } from '@/lib/formato';

export function PessoasETotal({ precoCentimos, max, inicial }: { precoCentimos: number; max: number; inicial: number }) {
  const [pessoas, setPessoas] = useState(inicial);
  return (
    <>
      <label>
        Pessoas
        <select name="pessoas" value={pessoas} onChange={(e) => setPessoas(Number(e.target.value))}>
          {Array.from({ length: max }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      <p className="total">
        <span>Total estimado</span>
        <strong>{euros(precoCentimos * pessoas)}</strong>
      </p>
    </>
  );
}

export function EscolhaPerfil({ inicial }: { inicial: 'turista' | 'agencia' }) {
  const [perfil, setPerfil] = useState(inicial);
  return (
    <>
      <fieldset className="segmentos">
        <legend>Tipo de conta</legend>
        {([['turista', 'Quero caminhar'], ['agencia', 'Sou agência']] as const).map(([valor, rotulo]) => (
          <label key={valor}>
            <input type="radio" name="perfil" value={valor} checked={perfil === valor} onChange={() => setPerfil(valor)} />
            <span>{rotulo}</span>
          </label>
        ))}
      </fieldset>
      {perfil === 'agencia' && (
        <>
          <label>Nome da agência<input name="agenciaNome" required maxLength={120} /></label>
          <label>Número de registo da empresa<input name="registo" required maxLength={40} /></label>
          <label>Sobre a agência (opcional)<textarea name="agenciaDescricao" rows={3} maxLength={500} /></label>
        </>
      )}
    </>
  );
}

export function EscolhaTrilha({ trilhas }: { trilhas: { id: number; nome: string }[] }) {
  const [escolha, setEscolha] = useState(trilhas.length ? '' : 'nova');
  return (
    <>
      <label>
        Trilha
        <select name="trilha" required value={escolha} onChange={(e) => setEscolha(e.target.value)}>
          <option value="" disabled>Escolha uma trilha</option>
          {trilhas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          <option value="nova">Cadastrar outra trilha</option>
        </select>
      </label>
      {escolha === 'nova' && (
        <fieldset className="grupo">
          <legend>Nova trilha</legend>
          <label>Nome da trilha<input name="trilhaNome" required maxLength={120} /></label>
          <label>Região<input name="regiao" required maxLength={80} placeholder="Ex.: Santana, Madeira" /></label>
          <div className="colunas">
            <label>Distância (km)<input name="distancia" required inputMode="decimal" /></label>
            <label>Desnível (m)<input name="desnivel" required inputMode="numeric" /></label>
            <label>
              Dificuldade
              <select name="dificuldade">
                {Object.entries(DIFICULDADES).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </label>
          </div>
          <label>Descrição<textarea name="descricao" required rows={4} maxLength={800} /></label>
        </fieldset>
      )}
    </>
  );
}
