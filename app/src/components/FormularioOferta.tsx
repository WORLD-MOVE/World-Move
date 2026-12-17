import { salvarOferta } from '@/acoes/negocio';
import { BENEFICIOS, type Beneficio } from '@/lib/constantes';
import type { Oferta, Trilha } from '@/lib/regras';
import { Formulario } from './Formulario';
import { EscolhaTrilha } from './Interativos';

const decimal = (n: number) => String(n).replace('.', ',');

export function FormularioOferta({ oferta, trilhas = [] }: { oferta?: Oferta; trilhas?: Trilha[] }) {
  return (
    <Formulario acao={salvarOferta} botao="Enviar para análise">
      {oferta
        ? <input type="hidden" name="id" value={oferta.id} />
        : <EscolhaTrilha trilhas={trilhas.map(({ id, nome }) => ({ id, nome }))} />}
      <div className="colunas">
        <label>Preço por pessoa (€)<input name="preco" required inputMode="decimal" defaultValue={oferta && decimal(oferta.preco_centimos / 100)} /></label>
        <label>Duração (horas)<input name="horas" required inputMode="decimal" defaultValue={oferta && decimal(Math.round(oferta.duracao_min / 0.6) / 100)} /></label>
        <label>Máximo de pessoas<input name="maxPessoas" required inputMode="numeric" defaultValue={oferta?.max_pessoas} /></label>
      </div>
      <label>Idiomas do guia<input name="idiomas" required maxLength={120} placeholder="Ex.: Português, inglês" defaultValue={oferta?.idiomas} /></label>
      <label>Ponto de encontro<input name="pontoEncontro" required maxLength={160} defaultValue={oferta?.ponto_encontro} /></label>
      <fieldset className="opcoes opcoes-lado">
        <legend>Benefícios</legend>
        {Object.entries(BENEFICIOS).map(([v, r]) => (
          <label key={v}>
            <input type="checkbox" name="beneficios" value={v} defaultChecked={oferta?.beneficios.includes(v as Beneficio)} />
            {r}
          </label>
        ))}
      </fieldset>
    </Formulario>
  );
}
