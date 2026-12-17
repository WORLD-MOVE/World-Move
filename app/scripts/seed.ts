/** Cria contas e trilhas de demonstração. Apaga os dados locais anteriores. */
import { base, executar, transacao, um } from '../src/lib/db.ts';
import { gerarHash } from '../src/lib/senha.ts';
import {
  agenciaDoUsuario, criarConta, criarOferta, decidirOferta, mudarEstadoAgencia, type NovaTrilha,
} from '../src/lib/regras.ts';
import type { Beneficio } from '../src/lib/constantes.ts';

if (process.env.NODE_ENV === 'production') {
  console.error('O seed é só para desenvolvimento.');
  process.exit(1);
}

// Senha das contas de demonstração. Nunca usar em produção.
const SENHA_DEMO = 'levada123';

transacao(() => {
  for (const tabela of ['reservas', 'ofertas', 'trilhas', 'agencias', 'sessoes', 'usuarios']) {
    base().exec(`DELETE FROM ${tabela}`);
  }
});

const senhaHash = await gerarHash(SENHA_DEMO);

executar(
  'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
  'Administração World Move', 'admin@worldmove.test', senhaHash, 'admin',
);
criarConta({ nome: 'Turista Demo', email: 'turista@worldmove.test', telefone: '', senhaHash, perfil: 'turista' });

function novaAgencia(nome: string, email: string, aprovada = true) {
  const usuarioId = criarConta({
    nome: `Responsável ${nome}`, email, telefone: '', senhaHash, perfil: 'agencia',
    agencia: { nome, registo: 'DEMO-0000', descricao: 'Agência fictícia para demonstração.' },
  });
  if (aprovada) mudarEstadoAgencia(agenciaDoUsuario(usuarioId)!.id, 'aprovada');
  return agenciaDoUsuario(usuarioId)!;
}

const agencias = [
  novaAgencia('Passo Verde', 'agencia@worldmove.test'),
  novaAgencia('Ilha a Pé', 'ilha@worldmove.test'),
  novaAgencia('Rota das Nuvens', 'nuvens@worldmove.test'),
];
const emAnalise = novaAgencia('Trilho Novo', 'nova@worldmove.test', false);

// Percursos reais da Madeira com valores aproximados: conferir antes de publicar.
const trilhas: NovaTrilha[] = [
  { nome: 'Levada das 25 Fontes', regiao: 'Calheta', distancia_km: 9, desnivel_m: 290, dificuldade: 'moderada', descricao: 'Caminho pela floresta Laurissilva do Rabaçal até uma lagoa alimentada por dezenas de nascentes.' },
  { nome: 'Levada do Caldeirão Verde', regiao: 'Santana', distancia_km: 13, desnivel_m: 110, dificuldade: 'moderada', descricao: 'Levada histórica com túneis escavados na rocha, que termina numa cascata dentro de um anfiteatro verde.' },
  { nome: 'Pico do Areeiro ao Pico Ruivo', regiao: 'Santana', distancia_km: 12, desnivel_m: 800, dificuldade: 'dificil', descricao: 'Travessia entre os picos mais altos da ilha, com escadarias, túneis e vista acima das nuvens.' },
  { nome: 'Vereda dos Balcões', regiao: 'Santana', distancia_km: 3, desnivel_m: 40, dificuldade: 'facil', descricao: 'Passeio curto e quase plano até um miradouro sobre o vale da Ribeira da Metade.' },
  { nome: 'Vereda da Ponta de São Lourenço', regiao: 'Machico', distancia_km: 6, desnivel_m: 180, dificuldade: 'moderada', descricao: 'Extremo leste da ilha, com falésias vulcânicas, vento e mar dos dois lados.' },
  { nome: 'Levada do Rei', regiao: 'Santana', distancia_km: 10, desnivel_m: 80, dificuldade: 'facil', descricao: 'Caminho tranquilo junto à água, por dentro da floresta, até a nascente do Ribeiro Bonito.' },
];

type Linha = [trilha: number, agencia: number, euros: number, minutos: number, max: number, beneficios: Beneficio[]];
const ofertas: Linha[] = [
  [0, 0, 32, 360, 12, ['guia', 'seguro', 'transfer']],
  [0, 1, 28, 330, 16, ['guia', 'seguro']],
  [0, 2, 45, 390, 8, ['guia', 'seguro', 'transfer', 'lanche', 'fotos']],
  [1, 0, 35, 420, 12, ['guia', 'seguro', 'transfer', 'equipamento']],
  [1, 2, 49, 450, 8, ['guia', 'seguro', 'transfer', 'lanche', 'equipamento']],
  [2, 1, 42, 420, 10, ['guia', 'seguro', 'transfer']],
  [2, 2, 58, 480, 6, ['guia', 'seguro', 'transfer', 'lanche', 'equipamento', 'fotos']],
  [3, 0, 18, 120, 15, ['guia', 'cancelamento']],
  [3, 1, 22, 150, 12, ['guia', 'transfer', 'cancelamento']],
  [4, 1, 30, 240, 14, ['guia', 'seguro', 'transfer']],
  [4, 0, 27, 210, 12, ['guia', 'seguro']],
  [5, 2, 39, 300, 8, ['guia', 'seguro', 'transfer', 'lanche']],
];

const trilhaIds = new Map<number, number>();
for (const [t, a, euros, duracaoMin, maxPessoas, beneficios] of ofertas) {
  const ofertaId = criarOferta(agencias[a], trilhaIds.get(t) ?? trilhas[t], {
    precoCentimos: euros * 100, duracaoMin, maxPessoas, beneficios,
    idiomas: 'Português, inglês',
    pontoEncontro: beneficios.includes('transfer') ? 'Recolha no hotel (Funchal)' : 'Início do percurso',
  });
  decidirOferta(ofertaId, true);
  trilhaIds.set(t, um<{ id: number }>('SELECT trilha_id AS id FROM ofertas WHERE id = ?', ofertaId)!.id);
}
criarOferta(emAnalise, trilhaIds.get(5)!, {
  precoCentimos: 2500, duracaoMin: 270, maxPessoas: 10, beneficios: ['guia'],
  idiomas: 'Português', pontoEncontro: 'Início do percurso',
});

console.log('Dados de demonstração criados. Contas e senha: veja o README.');
