export type Perfil = 'turista' | 'agencia' | 'admin';

export const DIFICULDADES = { facil: 'Fácil', moderada: 'Moderada', dificil: 'Difícil' } as const;
export type Dificuldade = keyof typeof DIFICULDADES;

export const BENEFICIOS = {
  transfer: 'Transfer do hotel',
  guia: 'Guia certificado',
  seguro: 'Seguro incluído',
  lanche: 'Lanche incluído',
  equipamento: 'Equipamento incluído',
  fotos: 'Fotos do passeio',
  cancelamento: 'Cancelamento grátis',
  privado: 'Grupo privado',
} as const;
export type Beneficio = keyof typeof BENEFICIOS;

export const ESTADOS_RESERVA = {
  pendente: 'Aguardando agência',
  confirmada: 'Confirmada',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
} as const;
export type EstadoReserva = keyof typeof ESTADOS_RESERVA;

export const ESTADOS_OFERTA = {
  pendente: 'Em análise',
  publicada: 'Publicada',
  pausada: 'Pausada',
  recusada: 'Recusada',
} as const;
export type EstadoOferta = keyof typeof ESTADOS_OFERTA;

export const ESTADOS_AGENCIA = {
  pendente: 'Em análise',
  aprovada: 'Aprovada',
  suspensa: 'Suspensa',
} as const;
export type EstadoAgencia = keyof typeof ESTADOS_AGENCIA;

export const ORDENS = {
  preco: 'Menor preço',
  curta: 'Menor distância',
  longa: 'Maior distância',
  ofertas: 'Mais agências',
} as const;
export type Ordem = keyof typeof ORDENS;

export function eChave<T extends object>(mapa: T, valor: unknown): valor is keyof T {
  return typeof valor === 'string' && Object.hasOwn(mapa, valor);
}
