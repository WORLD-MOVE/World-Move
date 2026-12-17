# App World Move

App responsivo para comparar levadas e trilhas de várias agências e pedir reservas.

## Testar no computador (Windows)

Precisa do [Node.js](https://nodejs.org) 22.18 ou mais recente. No PowerShell, dentro da pasta `app`:

1. Só na primeira vez, instale e crie os dados de demonstração:

   ```powershell
   npm install
   npm run seed
   ```

2. Abra o app:

   ```powershell
   npm run dev
   ```

3. No navegador, entre em <http://localhost:3000>. Para parar, use `Ctrl + C` no PowerShell.

`npm run seed` apaga os dados locais e volta ao estado inicial.

## Testar no celular

1. Ligue o celular e o computador na mesma rede Wi-Fi.
2. Com `npm run dev` aberto, veja a linha `Network` no PowerShell. Ela mostra um endereço como `http://192.168.1.20:3000`.
3. Digite esse endereço no navegador do celular.

Se não abrir, permita o Node.js em **redes privadas** quando o Windows perguntar sobre o firewall. Use isto só numa rede de confiança: enquanto o app estiver aberto, outros aparelhos da rede também podem acessá-lo.

## Contas de demonstração

A senha de todas é `levada123`. Elas existem só no banco local e nunca devem ir para produção.

| Perfil | E-mail |
| --- | --- |
| Turista | `turista@worldmove.test` |
| Agência aprovada | `agencia@worldmove.test` |
| Agência em análise | `nova@worldmove.test` |
| Administrador | `admin@worldmove.test` |

## O que já funciona

- **Turista:** busca com filtros, comparação de ofertas, pedido e cancelamento de reserva.
- **Agência:** cadastro, ofertas, novas trilhas e resposta aos pedidos.
- **Administrador:** aprovação de agências e de ofertas.

## Para quem desenvolve

- `npm test` testa as regras de negócio e `npm run tipos` confere os tipos.
- `src/lib/regras.ts` guarda as regras, `src/acoes` recebe os formulários e `src/app` tem as páginas.
- As contas de administrador são criadas direto no banco; não há cadastro público para elas.

## Antes de publicar

- Trocar o SQLite local por um banco gerenciado, com backup.
- Guardar no banco o limite de tentativas de login, que hoje fica na memória.
- Criar recuperação de senha, confirmação de e-mail e avisos por e-mail.
- Definir pagamentos, termos de uso, privacidade (RGPD/LGPD) e exclusão de conta.
- Conferir os dados das trilhas de demonstração e trocar as ilustrações por fotos reais.
