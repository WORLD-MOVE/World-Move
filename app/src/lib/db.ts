import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telefone TEXT NOT NULL DEFAULT '',
  senha_hash TEXT NOT NULL,
  perfil TEXT NOT NULL CHECK (perfil IN ('turista','agencia','admin')),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS agencias (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER NOT NULL UNIQUE REFERENCES usuarios(id),
  nome TEXT NOT NULL,
  registo TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente','aprovada','suspensa'))
) STRICT;
CREATE TABLE IF NOT EXISTS trilhas (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  regiao TEXT NOT NULL,
  distancia_km REAL NOT NULL CHECK (distancia_km > 0),
  desnivel_m INTEGER NOT NULL CHECK (desnivel_m >= 0),
  dificuldade TEXT NOT NULL CHECK (dificuldade IN ('facil','moderada','dificil')),
  descricao TEXT NOT NULL,
  aprovada INTEGER NOT NULL DEFAULT 0,
  criada_por INTEGER REFERENCES agencias(id)
) STRICT;
CREATE TABLE IF NOT EXISTS ofertas (
  id INTEGER PRIMARY KEY,
  trilha_id INTEGER NOT NULL REFERENCES trilhas(id),
  agencia_id INTEGER NOT NULL REFERENCES agencias(id),
  preco_centimos INTEGER NOT NULL CHECK (preco_centimos > 0),
  duracao_min INTEGER NOT NULL CHECK (duracao_min > 0),
  max_pessoas INTEGER NOT NULL CHECK (max_pessoas > 0),
  idiomas TEXT NOT NULL,
  ponto_encontro TEXT NOT NULL,
  beneficios TEXT NOT NULL DEFAULT '[]',
  estado TEXT NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente','publicada','pausada','recusada')),
  UNIQUE (trilha_id, agencia_id)
) STRICT;
CREATE TABLE IF NOT EXISTS reservas (
  id INTEGER PRIMARY KEY,
  oferta_id INTEGER NOT NULL REFERENCES ofertas(id),
  turista_id INTEGER NOT NULL REFERENCES usuarios(id),
  data TEXT NOT NULL,
  pessoas INTEGER NOT NULL CHECK (pessoas > 0),
  total_centimos INTEGER NOT NULL,
  nota TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendente' CHECK (estado IN ('pendente','confirmada','recusada','cancelada')),
  criada_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX IF NOT EXISTS idx_reservas_oferta ON reservas(oferta_id, data);
CREATE INDEX IF NOT EXISTS idx_reservas_turista ON reservas(turista_id);
`;

type Valor = string | number | null;

function abrir(): DatabaseSync {
  const arquivo = process.env.BASE_DADOS ?? path.join(process.cwd(), 'dados', 'world-move.db');
  if (arquivo !== ':memory:') mkdirSync(path.dirname(arquivo), { recursive: true });
  const conexao = new DatabaseSync(arquivo);
  conexao.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  conexao.exec(ESQUEMA);
  return conexao;
}

// O modo de desenvolvimento recarrega os módulos; a conexão fica no objeto global.
const guarda = globalThis as typeof globalThis & { baseWorldMove?: DatabaseSync };

export function base(): DatabaseSync {
  return (guarda.baseWorldMove ??= abrir());
}

// As linhas do SQLite vêm sem protótipo e o React não as serializa; por isso são copiadas.
export function todos<T>(sql: string, ...valores: Valor[]): T[] {
  return base().prepare(sql).all(...valores).map((linha) => ({ ...linha }) as T);
}

export function um<T>(sql: string, ...valores: Valor[]): T | undefined {
  const linha = base().prepare(sql).get(...valores);
  return linha ? ({ ...linha } as T) : undefined;
}

export function executar(sql: string, ...valores: Valor[]): { id: number; alteradas: number } {
  const r = base().prepare(sql).run(...valores);
  return { id: Number(r.lastInsertRowid), alteradas: Number(r.changes) };
}

/** `fn` precisa ser síncrona: a conexão é única e partilhada. */
export function transacao<T>(fn: () => T): T {
  base().exec('BEGIN IMMEDIATE');
  try {
    const resultado = fn();
    base().exec('COMMIT');
    return resultado;
  } catch (erro) {
    base().exec('ROLLBACK');
    throw erro;
  }
}
