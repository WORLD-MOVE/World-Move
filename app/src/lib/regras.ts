/** Regras de negócio. Não dependem do Next.js, por isso podem ser testadas isoladamente. */
import { executar, todos, transacao, um } from './db.ts';
import { criarSlug, eData, hoje } from './formato.ts';
import type {
  Beneficio, Dificuldade, EstadoAgencia, EstadoOferta, EstadoReserva, Ordem, Perfil,
} from './constantes.ts';

/** Erro esperado, com mensagem que pode ser mostrada ao usuário. */
export class ErroRegra extends Error {}

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new ErroRegra(mensagem);
}

/* ---------- Usuários ---------- */

export type Usuario = { id: number; nome: string; email: string; telefone: string; perfil: Perfil };
export type Agencia = {
  id: number; usuario_id: number; nome: string; registo: string; descricao: string; estado: EstadoAgencia;
};

type NovaConta = {
  nome: string; email: string; telefone: string; senhaHash: string;
  perfil: 'turista' | 'agencia';
  agencia?: { nome: string; registo: string; descricao: string };
};

export function criarConta(c: NovaConta): number {
  return transacao(() => {
    exigir(!um('SELECT 1 FROM usuarios WHERE email = ?', c.email), 'Já existe uma conta com este e-mail.');
    const { id } = executar(
      'INSERT INTO usuarios (nome, email, telefone, senha_hash, perfil) VALUES (?, ?, ?, ?, ?)',
      c.nome, c.email, c.telefone, c.senhaHash, c.perfil,
    );
    if (c.perfil === 'agencia') {
      exigir(c.agencia?.nome && c.agencia.registo, 'Preencha o nome e o número de registo da agência.');
      executar(
        'INSERT INTO agencias (usuario_id, nome, registo, descricao) VALUES (?, ?, ?, ?)',
        id, c.agencia.nome, c.agencia.registo, c.agencia.descricao,
      );
    }
    return id;
  });
}

export function agenciaDoUsuario(usuarioId: number): Agencia | undefined {
  return um<Agencia>('SELECT * FROM agencias WHERE usuario_id = ?', usuarioId);
}

/* ---------- Trilhas e ofertas ---------- */

export type Trilha = {
  id: number; slug: string; nome: string; regiao: string; distancia_km: number;
  desnivel_m: number; dificuldade: Dificuldade; descricao: string;
};
export type Oferta = {
  id: number; trilha_id: number; agencia_id: number; agencia: string; preco_centimos: number;
  duracao_min: number; max_pessoas: number; idiomas: string; ponto_encontro: string;
  beneficios: Beneficio[]; estado: EstadoOferta;
};
type ComoTexto<T extends { beneficios: unknown }> = Omit<T, 'beneficios'> & { beneficios: string };

function lerBeneficios<T extends { beneficios: Beneficio[] }>(linha: ComoTexto<T>): T {
  return { ...linha, beneficios: JSON.parse(linha.beneficios) } as unknown as T;
}

const VISIVEL = `o.estado = 'publicada' AND a.estado = 'aprovada'`;
const SELECIONAR_OFERTA = 'SELECT o.*, a.nome AS agencia FROM ofertas o JOIN agencias a ON a.id = o.agencia_id';
const OCUPADAS = `(SELECT COALESCE(SUM(r.pessoas), 0) FROM reservas r
  WHERE r.oferta_id = o.id AND r.data = ? AND r.estado = 'confirmada')`;

export type Filtros = {
  q?: string; regiao?: string; dificuldade?: Dificuldade; precoMax?: number;
  beneficios?: Beneficio[]; pessoas?: number; data?: string; ordem?: Ordem;
};

/** Ofertas visíveis ao público, da mais barata para a mais cara. */
export function ofertasVisiveis(f: Filtros = {}, trilhaId?: number): Oferta[] {
  const onde = [VISIVEL, `o.max_pessoas - ${OCUPADAS} >= ?`];
  const valores: (string | number)[] = [f.data ?? '', f.pessoas ?? 1];
  if (trilhaId) {
    onde.push('o.trilha_id = ?');
    valores.push(trilhaId);
  }
  if (f.precoMax) {
    onde.push('o.preco_centimos <= ?');
    valores.push(f.precoMax * 100);
  }
  return todos<ComoTexto<Oferta>>(
    `${SELECIONAR_OFERTA} WHERE ${onde.join(' AND ')} ORDER BY o.preco_centimos, o.id`, ...valores,
  )
    .map((o) => lerBeneficios<Oferta>(o))
    .filter((o) => (f.beneficios ?? []).every((b) => o.beneficios.includes(b)));
}

export type ResultadoBusca = Trilha & { ofertas: Oferta[] };

export function buscarTrilhas(f: Filtros = {}): ResultadoBusca[] {
  const porTrilha = new Map<number, Oferta[]>();
  for (const o of ofertasVisiveis(f)) {
    porTrilha.set(o.trilha_id, [...(porTrilha.get(o.trilha_id) ?? []), o]);
  }
  const termo = criarSlug(f.q ?? '');
  const resultado = todos<Trilha>('SELECT * FROM trilhas WHERE aprovada = 1')
    .map((t) => ({ ...t, ofertas: porTrilha.get(t.id) ?? [] }))
    .filter((t) => t.ofertas.length > 0)
    .filter((t) => !f.regiao || t.regiao === f.regiao)
    .filter((t) => !f.dificuldade || t.dificuldade === f.dificuldade)
    .filter((t) => criarSlug(`${t.nome} ${t.regiao}`).includes(termo));

  const preco = (t: ResultadoBusca) => t.ofertas[0].preco_centimos;
  const comparar: Record<Ordem, (a: ResultadoBusca, b: ResultadoBusca) => number> = {
    preco: (a, b) => preco(a) - preco(b),
    curta: (a, b) => a.distancia_km - b.distancia_km,
    longa: (a, b) => b.distancia_km - a.distancia_km,
    ofertas: (a, b) => b.ofertas.length - a.ofertas.length || preco(a) - preco(b),
  };
  return resultado.sort(comparar[f.ordem ?? 'preco']);
}

export function regioes(): string[] {
  return todos<{ regiao: string }>(
    `SELECT DISTINCT t.regiao FROM trilhas t JOIN ofertas o ON o.trilha_id = t.id
     JOIN agencias a ON a.id = o.agencia_id WHERE t.aprovada = 1 AND ${VISIVEL} ORDER BY t.regiao`,
  ).map((r) => r.regiao);
}

export function trilhaPublica(slug: string): Trilha | undefined {
  return um<Trilha>('SELECT * FROM trilhas WHERE slug = ? AND aprovada = 1', slug);
}

export function ofertaPublica(id: number): (Oferta & { trilha: Trilha }) | undefined {
  const linha = um<ComoTexto<Oferta>>(`${SELECIONAR_OFERTA} WHERE o.id = ? AND ${VISIVEL}`, id);
  const trilha = linha && um<Trilha>('SELECT * FROM trilhas WHERE id = ? AND aprovada = 1', linha.trilha_id);
  return trilha && { ...lerBeneficios<Oferta>(linha), trilha };
}

export type DadosOferta = {
  precoCentimos: number; duracaoMin: number; maxPessoas: number;
  idiomas: string; pontoEncontro: string; beneficios: Beneficio[];
};
export type NovaTrilha = Omit<Trilha, 'id' | 'slug'>;

/** Trilhas que a agência pode escolher: as aprovadas e as que ela mesma propôs. */
export function trilhasParaAgencia(agenciaId: number): Trilha[] {
  return todos<Trilha>('SELECT * FROM trilhas WHERE aprovada = 1 OR criada_por = ? ORDER BY nome', agenciaId);
}

function slugLivre(nome: string): string {
  const raiz = criarSlug(nome) || 'trilha';
  for (let n = 1; ; n++) {
    const slug = n === 1 ? raiz : `${raiz}-${n}`;
    if (!um('SELECT 1 FROM trilhas WHERE slug = ?', slug)) return slug;
  }
}

export function criarOferta(agencia: Agencia, trilha: number | NovaTrilha, d: DadosOferta): number {
  exigir(agencia.estado !== 'suspensa', 'A sua agência está suspensa. Fale com a World Move.');
  return transacao(() => {
    let trilhaId: number;
    if (typeof trilha === 'number') {
      exigir(
        um('SELECT 1 FROM trilhas WHERE id = ? AND (aprovada = 1 OR criada_por = ?)', trilha, agencia.id),
        'Escolha uma trilha da lista.',
      );
      exigir(
        !um('SELECT 1 FROM ofertas WHERE trilha_id = ? AND agencia_id = ?', trilha, agencia.id),
        'A sua agência já tem uma oferta nesta trilha. Edite a oferta existente.',
      );
      trilhaId = trilha;
    } else {
      trilhaId = executar(
        `INSERT INTO trilhas (slug, nome, regiao, distancia_km, desnivel_m, dificuldade, descricao, criada_por)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        slugLivre(trilha.nome), trilha.nome, trilha.regiao, trilha.distancia_km,
        trilha.desnivel_m, trilha.dificuldade, trilha.descricao, agencia.id,
      ).id;
    }
    return executar(
      `INSERT INTO ofertas (trilha_id, agencia_id, preco_centimos, duracao_min, max_pessoas, idiomas, ponto_encontro, beneficios)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      trilhaId, agencia.id, d.precoCentimos, d.duracaoMin, d.maxPessoas, d.idiomas, d.pontoEncontro,
      JSON.stringify(d.beneficios),
    ).id;
  });
}

/** Toda edição volta para análise, para que nada seja publicado sem curadoria. */
export function editarOferta(agenciaId: number, ofertaId: number, d: DadosOferta): void {
  const { alteradas } = executar(
    `UPDATE ofertas SET preco_centimos = ?, duracao_min = ?, max_pessoas = ?, idiomas = ?, ponto_encontro = ?,
     beneficios = ?, estado = 'pendente' WHERE id = ? AND agencia_id = ?`,
    d.precoCentimos, d.duracaoMin, d.maxPessoas, d.idiomas, d.pontoEncontro,
    JSON.stringify(d.beneficios), ofertaId, agenciaId,
  );
  exigir(alteradas, 'Oferta não encontrada.');
}

export function alternarPausa(agenciaId: number, ofertaId: number): void {
  const { alteradas } = executar(
    `UPDATE ofertas SET estado = CASE estado WHEN 'publicada' THEN 'pausada' ELSE 'publicada' END
     WHERE id = ? AND agencia_id = ? AND estado IN ('publicada', 'pausada')`, ofertaId, agenciaId,
  );
  exigir(alteradas, 'Só é possível pausar ou retomar ofertas já aprovadas.');
}

export type OfertaGestao = Oferta & {
  trilha: string; regiao: string; trilha_aprovada: number; distancia_km: number; desnivel_m: number;
  dificuldade: Dificuldade; descricao: string;
};
const SELECIONAR_GESTAO = `SELECT o.*, a.nome AS agencia, t.nome AS trilha, t.regiao, t.aprovada AS trilha_aprovada,
  t.distancia_km, t.desnivel_m, t.dificuldade, t.descricao
  FROM ofertas o JOIN agencias a ON a.id = o.agencia_id JOIN trilhas t ON t.id = o.trilha_id`;

export function ofertasDaAgencia(agenciaId: number): OfertaGestao[] {
  return todos<ComoTexto<OfertaGestao>>(`${SELECIONAR_GESTAO} WHERE a.id = ? ORDER BY t.nome`, agenciaId)
    .map((o) => lerBeneficios<OfertaGestao>(o));
}

export function ofertasEmAnalise(): OfertaGestao[] {
  return todos<ComoTexto<OfertaGestao>>(`${SELECIONAR_GESTAO} WHERE o.estado = 'pendente' ORDER BY o.id`)
    .map((o) => lerBeneficios<OfertaGestao>(o));
}

/* ---------- Reservas ---------- */

export type Reserva = {
  id: number; oferta_id: number; data: string; pessoas: number; total_centimos: number; nota: string;
  estado: EstadoReserva; trilha: string; slug: string; agencia: string; ponto_encontro: string;
  turista: string; email: string; telefone: string;
};
const SELECIONAR_RESERVA = `SELECT r.*, t.nome AS trilha, t.slug, a.nome AS agencia, o.ponto_encontro,
  u.nome AS turista, u.email, u.telefone
  FROM reservas r JOIN ofertas o ON o.id = r.oferta_id JOIN agencias a ON a.id = o.agencia_id
  JOIN trilhas t ON t.id = o.trilha_id JOIN usuarios u ON u.id = r.turista_id`;

function vagas(ofertaId: number, data: string): number {
  const linha = um<{ vagas: number }>(
    `SELECT o.max_pessoas - ${OCUPADAS} AS vagas FROM ofertas o WHERE o.id = ?`, data, ofertaId,
  );
  return linha?.vagas ?? 0;
}

export function criarReserva(
  turistaId: number, r: { ofertaId: number; data: string; pessoas: number; nota: string },
): number {
  return transacao(() => {
    const oferta = ofertaPublica(r.ofertaId);
    exigir(oferta, 'Esta oferta não está mais disponível.');
    exigir(eData(r.data) && r.data >= hoje(), 'Escolha uma data a partir de hoje.');
    exigir(Number.isInteger(r.pessoas) && r.pessoas > 0, 'Informe o número de pessoas.');
    const livres = vagas(oferta.id, r.data);
    exigir(r.pessoas <= livres, livres > 0 ? `Vagas livres nesta data: ${livres}.` : 'Não há vagas nesta data.');
    exigir(
      !um(
        `SELECT 1 FROM reservas WHERE oferta_id = ? AND turista_id = ? AND data = ?
         AND estado IN ('pendente','confirmada')`, oferta.id, turistaId, r.data,
      ),
      'Você já tem um pedido para este passeio nesta data.',
    );
    return executar(
      'INSERT INTO reservas (oferta_id, turista_id, data, pessoas, total_centimos, nota) VALUES (?, ?, ?, ?, ?, ?)',
      oferta.id, turistaId, r.data, r.pessoas, r.pessoas * oferta.preco_centimos, r.nota,
    ).id;
  });
}

export function reservasDoTurista(turistaId: number): Reserva[] {
  return todos<Reserva>(`${SELECIONAR_RESERVA} WHERE r.turista_id = ? ORDER BY r.data DESC, r.id DESC`, turistaId);
}

export function reservasDaAgencia(agenciaId: number): Reserva[] {
  return todos<Reserva>(
    `${SELECIONAR_RESERVA} WHERE a.id = ? ORDER BY r.estado = 'pendente' DESC, r.data DESC, r.id DESC`, agenciaId,
  );
}

export function cancelarReserva(turistaId: number, reservaId: number): void {
  const { alteradas } = executar(
    `UPDATE reservas SET estado = 'cancelada' WHERE id = ? AND turista_id = ? AND data >= ?
     AND estado IN ('pendente','confirmada')`, reservaId, turistaId, hoje(),
  );
  exigir(alteradas, 'Esta reserva não pode mais ser cancelada.');
}

export function decidirReserva(agencia: Agencia, reservaId: number, estado: 'confirmada' | 'recusada'): void {
  exigir(agencia.estado === 'aprovada', 'A sua agência não está aprovada.');
  transacao(() => {
    const r = um<{ oferta_id: number; data: string; pessoas: number }>(
      `SELECT r.oferta_id, r.data, r.pessoas FROM reservas r JOIN ofertas o ON o.id = r.oferta_id
       WHERE r.id = ? AND o.agencia_id = ? AND r.estado = 'pendente'`, reservaId, agencia.id,
    );
    exigir(r, 'Este pedido já foi respondido ou cancelado.');
    if (estado === 'confirmada') {
      exigir(r.data >= hoje(), 'A data deste pedido já passou.');
      exigir(r.pessoas <= vagas(r.oferta_id, r.data), 'Não há vagas suficientes nesta data.');
    }
    executar('UPDATE reservas SET estado = ? WHERE id = ?', estado, reservaId);
  });
}

/* ---------- Administração ---------- */

export function todasAgencias(): (Agencia & { email: string; ofertas: number })[] {
  return todos(
    `SELECT a.*, u.email, (SELECT COUNT(*) FROM ofertas o WHERE o.agencia_id = a.id) AS ofertas
     FROM agencias a JOIN usuarios u ON u.id = a.usuario_id ORDER BY a.estado = 'pendente' DESC, a.nome`,
  );
}

export function mudarEstadoAgencia(agenciaId: number, estado: 'aprovada' | 'suspensa'): void {
  exigir(executar('UPDATE agencias SET estado = ? WHERE id = ?', estado, agenciaId).alteradas, 'Agência não encontrada.');
}

export function decidirOferta(ofertaId: number, aprovar: boolean): void {
  transacao(() => {
    const oferta = um<{ trilha_id: number; agencia: EstadoAgencia }>(
      `SELECT o.trilha_id, a.estado AS agencia FROM ofertas o JOIN agencias a ON a.id = o.agencia_id
       WHERE o.id = ? AND o.estado = 'pendente'`, ofertaId,
    );
    exigir(oferta, 'Esta oferta já foi analisada.');
    if (aprovar) {
      exigir(oferta.agencia === 'aprovada', 'Aprove a agência antes de publicar a oferta.');
      executar('UPDATE trilhas SET aprovada = 1 WHERE id = ?', oferta.trilha_id);
    }
    executar('UPDATE ofertas SET estado = ? WHERE id = ?', aprovar ? 'publicada' : 'recusada', ofertaId);
  });
}

export type Resumo = { turistas: number; agencias: number; ofertas: number; reservas: number };

export function resumo(): Resumo {
  return um<Resumo>(`SELECT
    (SELECT COUNT(*) FROM usuarios WHERE perfil = 'turista') AS turistas,
    (SELECT COUNT(*) FROM agencias WHERE estado = 'aprovada') AS agencias,
    (SELECT COUNT(*) FROM ofertas WHERE estado = 'publicada') AS ofertas,
    (SELECT COUNT(*) FROM reservas) AS reservas`)!;
}
