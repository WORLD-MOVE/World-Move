/** Leitura e validação dos campos dos formulários, sempre no servidor. */
import { BENEFICIOS, DIFICULDADES, eChave, type Beneficio } from './constantes.ts';
import { ErroRegra, type DadosOferta, type NovaTrilha } from './regras.ts';

export type Estado = { erro?: string; ok?: string };

export function texto(form: FormData, campo: string, rotulo: string, max = 120, obrigatorio = true): string {
  const valor = form.get(campo);
  const limpo = typeof valor === 'string' ? valor.trim() : '';
  if (obrigatorio && !limpo) throw new ErroRegra(`Preencha o campo "${rotulo}".`);
  if (limpo.length > max) throw new ErroRegra(`O campo "${rotulo}" aceita até ${max} caracteres.`);
  return limpo;
}

export function numero(form: FormData, campo: string, rotulo: string, min: number, max: number, inteiro = true): number {
  const bruto = texto(form, campo, rotulo, 20).replace(',', '.');
  const valor = Number(bruto);
  if (!Number.isFinite(valor) || valor < min || valor > max || (inteiro && !Number.isInteger(valor))) {
    throw new ErroRegra(`"${rotulo}" deve ser um número${inteiro ? ' inteiro' : ''} entre ${min} e ${max}.`);
  }
  return valor;
}

export function email(form: FormData): string {
  const valor = texto(form, 'email', 'E-mail', 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) throw new ErroRegra('Informe um e-mail válido.');
  return valor;
}

/** A senha não é aparada: espaços podem fazer parte dela. */
export function senha(form: FormData, campo = 'senha'): string {
  const valor = form.get(campo);
  if (typeof valor !== 'string' || valor.length < 8 || valor.length > 200) {
    throw new ErroRegra('A senha precisa ter pelo menos 8 caracteres.');
  }
  return valor;
}

export function lerOferta(form: FormData): DadosOferta {
  return {
    precoCentimos: Math.round(numero(form, 'preco', 'Preço por pessoa', 1, 10000, false) * 100),
    duracaoMin: Math.round(numero(form, 'horas', 'Duração em horas', 0.5, 240, false) * 60),
    maxPessoas: numero(form, 'maxPessoas', 'Máximo de pessoas', 1, 100),
    idiomas: texto(form, 'idiomas', 'Idiomas'),
    pontoEncontro: texto(form, 'pontoEncontro', 'Ponto de encontro', 160),
    beneficios: [...new Set(form.getAll('beneficios'))].filter((b): b is Beneficio => eChave(BENEFICIOS, b)),
  };
}

export function lerTrilha(form: FormData): NovaTrilha {
  const dificuldade = form.get('dificuldade');
  if (!eChave(DIFICULDADES, dificuldade)) throw new ErroRegra('Escolha a dificuldade da trilha.');
  return {
    nome: texto(form, 'trilhaNome', 'Nome da trilha'),
    regiao: texto(form, 'regiao', 'Região', 80),
    distancia_km: numero(form, 'distancia', 'Distância', 0.1, 500, false),
    desnivel_m: numero(form, 'desnivel', 'Desnível', 0, 9000),
    dificuldade,
    descricao: texto(form, 'descricao', 'Descrição', 800),
  };
}
