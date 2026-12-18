# World Move

Comparador de levadas, trilhas e caminhadas: as agências publicam os passeios e o turista compara e reserva.

## Pastas

- `site/`: site institucional, baseado no template Turie (ThemeForest/Envato), com a marca World Move.

> **Mantenha este repositório privado.** O template e as fontes Font Awesome Pro em `site/` têm licença paga e não podem ser redistribuídos.

## Abrir o site

Abra `site/home.html` no navegador. O `site/index.html` apenas reencaminha para ela, para o endereço principal do site continuar a funcionar.

## Paleta de cores da marca

| Nome | Cor | Variável CSS |
| --- | --- | --- |
| Forest | `#0B3D2E` | `--tp-brand-forest` |
| Sage | `#5E8F6B` | `--tp-brand-sage` |
| Mint | `#B7D8B7` | `--tp-brand-mint` |
| Amber | `#F4B43E` | `--tp-brand-amber` |
| Cream | `#F7F5EB` | `--tp-brand-cream` |

As variáveis estão em `site/assets/css/main.css` e em `site/assets/scss/utils/_colors.scss`. Por agora estão só guardadas: o site ainda usa as cores do template.

## Idiomas

O site está escrito em português de Portugal. O seletor no cabeçalho troca o idioma no navegador, sem recarregar páginas diferentes:

- `site/assets/js/wm-i18n.js` faz a troca e guarda a escolha.
- `site/assets/js/i18n/<código>.js` tem um dicionário por idioma: texto em português → tradução.
- Ao mudar ou acrescentar um texto em português, acrescente a mesma frase (igual, sem quebras) a cada dicionário. O que não estiver no dicionário fica em português.

## Página de experiências

`site/experiencias.html` lista as levadas com filtros. Os dados estão em `site/assets/js/wm-experiencias-data.js` e, quando houver backend, passam a vir do registo das agências e dos guias com os mesmos campos.

A página funciona como um comparador: barra de pesquisa, filtros rápidos, painel com todos os filtros, várias ofertas por levada e mapa (Leaflet, em `site/assets/vendor/leaflet`, com mapas do OpenStreetMap). O carrossel "As Melhores Experiências" da home usa os mesmos dados (`wm-home-ofertas.js`). A lista oficial de percursos (códigos PR) está em `docs/percursos-oficiais-madeira.md`.

## Pendências do site

- O endereço `contato@worldmove.example` é provisório: trocar pelo e-mail real da empresa.
- As fotos são marcadores cinzentos do template, e os textos ainda estão em inglês.
- Os vídeos de demonstração ainda vêm do servidor do autor do template.
