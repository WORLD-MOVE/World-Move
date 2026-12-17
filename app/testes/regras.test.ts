import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.BASE_DADOS = ':memory:';
const r = await import('../src/lib/regras.ts');
const { conferirSenha, gerarHash } = await import('../src/lib/senha.ts');

const FUTURO = '2099-05-10';
const oferta = {
  precoCentimos: 3500, duracaoMin: 300, maxPessoas: 4, idiomas: 'Português',
  pontoEncontro: 'Funchal', beneficios: ['guia' as const],
};
const novaTrilha = {
  nome: 'Levada de Teste', regiao: 'Santana', distancia_km: 8, desnivel_m: 100,
  dificuldade: 'facil' as const, descricao: 'Teste',
};
let n = 0;

function turista(): number {
  return r.criarConta({ nome: 'Turista', email: `t${++n}@exemplo.test`, telefone: '', senhaHash: 'x', perfil: 'turista' });
}

function agencia() {
  const id = r.criarConta({
    nome: 'Dono', email: `a${++n}@exemplo.test`, telefone: '', senhaHash: 'x', perfil: 'agencia',
    agencia: { nome: `Agência ${n}`, registo: '1', descricao: '' },
  });
  return () => r.agenciaDoUsuario(id)!;
}

function ofertaPublicada(precoCentimos = 3500, trilha: number | typeof novaTrilha = novaTrilha) {
  const a = agencia();
  r.mudarEstadoAgencia(a().id, 'aprovada');
  const id = r.criarOferta(a(), trilha, { ...oferta, precoCentimos });
  r.decidirOferta(id, true);
  return { a, id };
}

test('senha: aceita a correta e recusa a errada', async () => {
  const hash = await gerarHash('segredo-de-teste');
  assert.equal(await conferirSenha('segredo-de-teste', hash), true);
  assert.equal(await conferirSenha('outra', hash), false);
});

test('e-mail não pode repetir', () => {
  const c = { nome: 'X', email: 'igual@exemplo.test', telefone: '', senhaHash: 'x', perfil: 'turista' as const };
  r.criarConta(c);
  assert.throws(() => r.criarConta(c), r.ErroRegra);
});

test('oferta só aparece com agência e oferta aprovadas', () => {
  const a = agencia();
  const id = r.criarOferta(a(), novaTrilha, oferta);
  assert.equal(r.ofertaPublica(id), undefined);
  assert.throws(() => r.decidirOferta(id, true), /Aprove a agência/);
  r.mudarEstadoAgencia(a().id, 'aprovada');
  r.decidirOferta(id, true);
  assert.ok(r.ofertaPublica(id));
  r.mudarEstadoAgencia(a().id, 'suspensa');
  assert.equal(r.ofertaPublica(id), undefined);
});

test('busca compara agências e mostra a mais barata primeiro', () => {
  const cara = ofertaPublicada(6000, { ...novaTrilha, nome: 'Comparação Única' });
  const barata = ofertaPublicada(2500, r.ofertaPublica(cara.id)!.trilha.id);
  const [t] = r.buscarTrilhas({ q: 'comparacao unica' });
  assert.deepEqual(t.ofertas.map((o) => o.id), [barata.id, cara.id]);
  assert.equal(r.buscarTrilhas({ q: 'comparação', precoMax: 10 }).length, 0);
  assert.equal(r.buscarTrilhas({ q: 'comparação', beneficios: ['transfer'] }).length, 0);
});

test('editar oferta devolve para análise; outra agência não edita', () => {
  const { a, id } = ofertaPublicada();
  assert.throws(() => r.editarOferta(agencia()().id, id, oferta), r.ErroRegra);
  r.editarOferta(a().id, id, oferta);
  assert.equal(r.ofertaPublica(id), undefined);
  assert.throws(() => r.alternarPausa(a().id, id), r.ErroRegra);
});

test('reserva respeita data, vagas e duplicidade', () => {
  const { a, id } = ofertaPublicada();
  const t = turista();
  const pedir = (quem: number, pessoas: number, data = FUTURO) =>
    r.criarReserva(quem, { ofertaId: id, data, pessoas, nota: '' });
  assert.throws(() => pedir(t, 1, '2020-01-01'), /a partir de hoje/);
  assert.throws(() => pedir(t, 1, '2099-02-31'), /a partir de hoje/);
  assert.throws(() => pedir(t, 5), /livres nesta data: 4/);
  const primeira = pedir(t, 3);
  assert.equal(r.reservasDoTurista(t)[0].total_centimos, 10500);
  assert.throws(() => pedir(t, 1), /já tem um pedido/);
  const segunda = pedir(turista(), 2);
  r.decidirReserva(a(), primeira, 'confirmada');
  assert.throws(() => r.decidirReserva(a(), segunda, 'confirmada'), /vagas/);
  assert.equal(r.ofertasVisiveis({ data: FUTURO, pessoas: 2 }, r.ofertaPublica(id)!.trilha_id).length, 0);
});

test('cada um só mexe nas próprias reservas', () => {
  const { a, id } = ofertaPublicada();
  const t = turista();
  const reserva = r.criarReserva(t, { ofertaId: id, data: FUTURO, pessoas: 1, nota: '' });
  assert.throws(() => r.decidirReserva(ofertaPublicada().a(), reserva, 'confirmada'), r.ErroRegra);
  assert.throws(() => r.cancelarReserva(turista(), reserva), r.ErroRegra);
  r.cancelarReserva(t, reserva);
  assert.throws(() => r.decidirReserva(a(), reserva, 'confirmada'), r.ErroRegra);
});
