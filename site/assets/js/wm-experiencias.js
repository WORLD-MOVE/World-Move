/* Página Todas as experiências: pesquisa, filtros, ofertas e mapa das levadas */
(function () {
   'use strict';
   var dados = window.WM_LEVADAS || [];
   var form = document.getElementById('wm-filtros');
   var lista = document.getElementById('wm-resultados');
   var contador = document.getElementById('wm-contador');
   if (!form || !lista) return;

   var t = function (s) { return window.wmT ? window.wmT(s) : s; };
   var params = new URLSearchParams(window.location.search);
   var eu = null; // posição do visitante, só quando a pede

   // ---------- Opções que dependem do catálogo ----------
   function unicos(lista) {
      var vistos = {};
      lista.forEach(function (v) { vistos[v] = true; });
      return Object.keys(vistos).sort(function (a, b) { return a.localeCompare(b, 'pt'); });
   }
   function preencher(id, nome, valores) {
      var caixa = document.getElementById(id);
      if (!caixa) return;
      caixa.innerHTML = valores.map(function (v) {
         return '<label class="wm-check"><input type="checkbox" name="' + nome + '" value="' + v + '"> <span>' + v + '</span></label>';
      }).join('');
   }
   var todas = function (campo) { return [].concat.apply([], dados.map(function (l) { return [].concat(l[campo]); })); };
   preencher('wm-f-zona', 'zona', unicos(todas('zona')));
   preencher('wm-f-idioma', 'idioma', unicos(todas('idiomas')));
   preencher('wm-f-parceiro', 'parceiro', unicos(todas('ofertas').map(function (o) { return o.parceiro; })));

   // ---------- Valores vindos da home ou de um link ----------
   if (params.get('q')) form.q.value = params.get('q');
   var dataPedida = params.get('data');
   if (dataPedida) {
      var iso = /^\d{4}-\d{2}-\d{2}$/.test(dataPedida) ? dataPedida : '';
      if (!iso) {
         var d = new Date(dataPedida.split(' - ')[0]);
         if (!isNaN(d)) iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
      if (iso) form.data.value = iso;
   }
   if (params.get('pessoas')) form.pessoas.value = params.get('pessoas');
   if (params.get('ordem')) form.ordem.value = params.get('ordem');

   // ---------- Utilitários ----------
   function marcados(nome) {
      var vistos = {};
      [].slice.call(form.querySelectorAll('input[name="' + nome + '"]:checked')).forEach(function (i) { vistos[i.value] = true; });
      return Object.keys(vistos);
   }
   function ligado(nome) { return !!form.querySelector('input[name="' + nome + '"]:checked'); }
   function normal(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
   function temTodos(l, pedidos) { return pedidos.every(function (p) { return l.indexOf(p) !== -1; }); }
   function temAlgum(l, pedidos) { return !pedidos.length || pedidos.some(function (p) { return l.indexOf(p) !== -1; }); }
   function num(n) { return String(n).replace('.', ','); }
   function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
   function distancia(a, b) {
      var r = Math.PI / 180, R = 6371;
      var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
      var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return 2 * R * Math.asin(Math.sqrt(h));
   }
   var limiteProcura = dados.map(function (l) { return l.procura; }).sort(function (a, b) { return b - a; })[Math.min(9, dados.length - 1)];

   // ---------- Filtrar e ordenar ----------
   function filtrar() {
      var q = normal(form.q.value);
      var f = {
         zonas: marcados('zona'), tipos: marcados('tipo'), difs: marcados('dificuldade'), duracoes: marcados('duracao'),
         idiomas: marcados('idioma'), servicos: marcados('servico'), inclui: marcados('inclui'), destaques: marcados('destaque'),
         parceiros: marcados('parceiro'), transportes: marcados('transporte'),
         min: parseFloat(form.preco_min.value) || 0, max: parseFloat(form.preco_max.value) || Infinity
      };

      var r = [];
      dados.forEach(function (l) {
         var texto = normal([l.nome, l.zona, l.pr, l.tipo, l.destaques.join(' '), l.ofertas.map(function (o) { return o.parceiro; }).join(' ')].join(' '));
         if (q && texto.indexOf(q) === -1) return;
         if (f.zonas.length && f.zonas.indexOf(l.zona) === -1) return;
         if (f.tipos.length && f.tipos.indexOf(l.tipo) === -1) return;
         if (f.difs.length && f.difs.indexOf(l.dificuldade) === -1) return;
         if (f.duracoes.length && !f.duracoes.some(function (d) {
            return (d === 'curta' && l.horas <= 2) || (d === 'media' && l.horas > 2 && l.horas <= 4) || (d === 'longa' && l.horas > 4);
         })) return;
         if (!temAlgum(l.idiomas, f.idiomas)) return;
         if (!temTodos(l.inclui, f.inclui)) return;
         if (!temTodos(l.destaques, f.destaques)) return;
         if (ligado('criancas') && !l.criancas) return;
         if (ligado('sem_tuneis') && l.tuneis) return;
         if (ligado('cancelamento') && !l.cancelamento) return;
         if (ligado('promocao') && !l.promo) return;
         if (ligado('procuradas') && l.procura < limiteProcura) return;
         if (ligado('oficial') && !l.pr) return;
         if (ligado('com_foto') && !l.img) return;

         // Ofertas que respeitam os filtros de parceiro, serviço, transporte e preço
         var ofertas = l.ofertas.filter(function (o) {
            return (!f.servicos.length || f.servicos.indexOf(o.tipo) !== -1) &&
               (!f.parceiros.length || f.parceiros.indexOf(o.parceiro) !== -1) &&
               (!f.transportes.length || f.transportes.indexOf(o.transporte) !== -1) &&
               o.preco >= f.min && o.preco <= f.max;
         });
         if (!ofertas.length) return;
         r.push({ l: l, ofertas: ofertas, km: eu ? distancia(eu, l) : null });
      });

      var ordem = form.ordem.value;
      var peso = { 'Fácil': 1, 'Moderado': 2, 'Desafiante': 3 };
      r.sort(function (a, b) {
         if (ordem === 'preco-asc') return a.ofertas[0].preco - b.ofertas[0].preco;
         if (ordem === 'preco-desc') return b.ofertas[0].preco - a.ofertas[0].preco;
         if (ordem === 'procura') return b.l.procura - a.l.procura;
         if (ordem === 'promocao') return (b.l.promo || 0) - (a.l.promo || 0) || b.l.procura - a.l.procura;
         if (ordem === 'distancia' && eu) return a.km - b.km;
         if (ordem === 'duracao') return a.l.horas - b.l.horas;
         if (ordem === 'dificuldade') return peso[a.l.dificuldade] - peso[b.l.dificuldade];
         // Recomendados: com foto e mais procurados primeiro
         return (b.l.img ? 1 : 0) - (a.l.img ? 1 : 0) || b.l.procura - a.l.procura;
      });
      desenhar(r);
      atualizarMapa(r);
      contarFiltros();
   }

   // ---------- Resultados ----------
   function classeNivel(d) { return d === 'Fácil' ? 'is-facil' : d === 'Moderado' ? 'is-moderado' : 'is-desafiante'; }
   function pessoas() { return Math.max(1, parseInt(form.pessoas.value, 10) || 1); }
   function linkReserva(l, o) {
      var p = new URLSearchParams({ levada: l.slug, oferta: o.parceiro });
      if (form.data.value) p.set('data', form.data.value);
      p.set('pessoas', pessoas());
      return 'tour-checkout.html?' + p.toString();
   }
   function etiqueta(l) {
      if (l.promo) return '<span class="wm-oferta-tag is-promo"><i class="fa-regular fa-arrow-trend-down" aria-hidden="true"></i> <span>' + t('Promoção') + '</span> -' + l.promo + '%</span>';
      if (l.procura >= limiteProcura) return '<span class="wm-oferta-tag is-procura"><i class="fa-regular fa-fire" aria-hidden="true"></i> <span>' + t('Mais procurada') + '</span></span>';
      return '';
   }
   function preco(o) {
      return (o.precoAntigo ? '<s>' + o.precoAntigo + ' €</s> ' : '') + '<strong>' + o.preco + ' €</strong>';
   }

   function desenhar(r) {
      var total = r.reduce(function (s, x) { return s + x.ofertas.length; }, 0);
      contador.innerHTML = t('Encontrámos {n} experiências com {o} ofertas').replace('{n}', '<strong>' + r.length + '</strong>').replace('{o}', '<strong>' + total + '</strong>');
      if (!r.length) {
         lista.innerHTML = '<div class="wm-vazio"><i class="fa-regular fa-person-hiking" aria-hidden="true"></i><p>' + t('Nenhuma experiência com estes filtros.') + '</p><button type="button" class="wm-link-btn" data-limpar>' + t('Limpar filtros') + '</button></div>';
         return;
      }
      var n = pessoas();
      lista.innerHTML = r.map(function (x) {
         var l = x.l, melhor = x.ofertas[0], outras = x.ofertas.slice(1);
         var foto = l.img
            ? '<img src="assets/img/experiencias/' + l.img + '" width="720" height="480" loading="lazy" alt="' + esc(l.nome) + '">'
            : '<span class="wm-res-sem-foto" aria-hidden="true"><i class="fa-regular fa-mountains"></i></span>';
         var perto = x.km !== null ? ' · <span class="wm-res-km">' + t('a {km} km de si').replace('{km}', num(Math.round(x.km * 10) / 10)) + '</span>' : '';
         var aviso = l.tuneis ? '<li><i class="fa-regular fa-flashlight" aria-hidden="true"></i> ' + t('Tem túneis: leve lanterna') + '</li>' : '';
         return '' +
            '<article class="wm-res" id="res-' + l.slug + '" data-slug="' + l.slug + '">' +
            '<div class="wm-res-thumb">' + foto + (l.pr ? '<span class="wm-res-pr" title="' + t('Percurso oficial') + '">' + l.pr + '</span>' : '') + '</div>' +

            '<div class="wm-res-info">' +
            '<h3>' + esc(l.nome) + '</h3>' +
            '<p class="wm-exp-meta"><span class="wm-exp-level ' + classeNivel(l.dificuldade) + '">' + l.dificuldade + '</span> · ' + num(l.horas) + 'h · ' + num(l.km) + ' km · <span>' + l.percurso + '</span></p>' +
            '<p class="wm-res-linha"><i class="fa-regular fa-location-dot" aria-hidden="true"></i> <span>' + l.zona + '</span>' + perto + '</p>' +
            '<p class="wm-res-linha"><i class="fa-regular fa-sparkles" aria-hidden="true"></i> ' + l.destaques.map(function (d) { return '<span>' + d + '</span>'; }).join(', ') + ' · ' + l.inclui.map(function (d) { return '<span>' + d + '</span>'; }).join(', ') + '</p>' +
            '<p class="wm-res-desc">' + l.descricao + '</p>' +
            '<details class="wm-res-mais"><summary>' + t('Mais informações') + '</summary><ul>' +
            (l.pr ? '<li><i class="fa-regular fa-signs-post" aria-hidden="true"></i> <span>' + t('Percurso oficial') + '</span>: ' + l.pr + '</li>' : '') +
            '<li><i class="fa-regular fa-route" aria-hidden="true"></i> <span>' + t('Percurso') + '</span>: <span>' + l.percurso + '</span>, ' + num(l.km) + ' km, ' + num(l.horas) + 'h</li>' +
            '<li><i class="fa-regular fa-mountain" aria-hidden="true"></i> <span>' + t('Altitude máxima') + '</span>: ' + l.altitude + ' m</li>' +
            '<li><i class="fa-regular fa-language" aria-hidden="true"></i> <span>' + t('Idiomas dos guias') + '</span>: ' + l.idiomas.join(', ') + '</li>' +
            '<li><i class="fa-regular fa-child" aria-hidden="true"></i> ' + (l.criancas ? t('Adequado a crianças') : t('Não recomendado a crianças')) + '</li>' +
            '<li><i class="fa-regular fa-calendar-xmark" aria-hidden="true"></i> ' + (l.cancelamento ? t('Cancelamento grátis até 24h antes') : t('Sem cancelamento grátis')) + '</li>' +
            aviso +
            '<li><i class="fa-regular fa-utensils" aria-hidden="true"></i> ' + t('Restaurantes parceiros perto do fim do percurso, em breve') + '</li>' +
            '</ul></details>' +
            '</div>' +

            '<div class="wm-res-oferta">' +
            '<div class="wm-oferta-box">' + etiqueta(l) +
            '<p class="wm-oferta-parceiro"><span>' + melhor.parceiro + '</span></p>' +
            '<p class="wm-oferta-check"><i class="fa-solid fa-badge-check" aria-hidden="true"></i> ' + t('Reserva direta com o parceiro') + '</p>' +
            '<p class="wm-oferta-check"><i class="fa-regular fa-van-shuttle" aria-hidden="true"></i> <span>' + melhor.transporte + '</span></p>' +
            '<span class="wm-oferta-melhor">' + t('Melhor preço') + '</span>' +
            '<div class="wm-oferta-fundo"><p class="wm-oferta-preco">' + preco(melhor) + '<small>' + t('por pessoa') + ' · ' + (melhor.preco * n) + ' € ' + t('total') + '</small></p>' +
            '<a class="wm-btn-oferta" href="' + linkReserva(l, melhor) + '">' + t('Ver oferta') + ' <i class="fa-regular fa-chevron-right" aria-hidden="true"></i></a></div>' +
            '</div>' +
            (outras.length ? '<details class="wm-outras"><summary><span>' + t('Mais ofertas') + ' (' + outras.length + ') · <b>' + outras[0].preco + ' €</b></span><i class="fa-regular fa-chevron-down" aria-hidden="true"></i></summary><ul>' +
               outras.map(function (o) {
                  return '<li><span><b>' + o.preco + ' €</b> <span>' + o.parceiro + '</span><small><span>' + o.transporte + '</span></small></span><a href="' + linkReserva(l, o) + '">' + t('Reservar') + '</a></li>';
               }).join('') + '</ul></details>' : '') +
            '</div>' +
            '</article>';
      }).join('');
   }

   // ---------- Mapa ----------
   var mapa = null, camada = null, marcas = {}, marcaEu = null;
   function iniciarMapa() {
      if (mapa || !window.L || !document.getElementById('wm-mapa')) return;
      mapa = L.map('wm-mapa', { scrollWheelZoom: false, zoomControl: true }).setView([32.75, -16.98], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
         maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(mapa);
      camada = L.layerGroup().addTo(mapa);
   }
   function atualizarMapa(r) {
      iniciarMapa();
      if (!mapa) return;
      camada.clearLayers();
      marcas = {};
      var pontos = [];
      r.forEach(function (x) {
         var l = x.l;
         var icone = L.divIcon({ className: 'wm-pino', html: '<span>' + x.ofertas[0].preco + ' €</span>', iconSize: null });
         var m = L.marker([l.lat, l.lng], { icon: icone, title: l.nome, keyboard: true }).addTo(camada);
         m.on('click', function () {
            var card = document.getElementById('res-' + l.slug);
            if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); destacar(l.slug); }
         });
         marcas[l.slug] = m;
         pontos.push([l.lat, l.lng]);
      });
      if (pontos.length) mapa.fitBounds(pontos, { padding: [30, 30], maxZoom: 13 });
   }
   function destacar(slug) {
      Object.keys(marcas).forEach(function (s) {
         var el = marcas[s].getElement();
         if (el) el.classList.toggle('is-ativo', s === slug);
      });
      if (marcas[slug]) marcas[slug].setZIndexOffset(1000);
      [].forEach.call(lista.querySelectorAll('.wm-res'), function (c) { c.classList.toggle('is-ativo', c.getAttribute('data-slug') === slug); });
   }
   lista.addEventListener('mouseover', function (e) {
      var c = e.target.closest('.wm-res');
      if (c) destacar(c.getAttribute('data-slug'));
   });

   // ---------- Perto de mim ----------
   var botaoPerto = document.getElementById('wm-perto');
   function pedirLocalizacao() {
      if (!navigator.geolocation) { avisar(t('O seu navegador não permite obter a localização.')); return; }
      botaoPerto.classList.add('is-a-carregar');
      navigator.geolocation.getCurrentPosition(function (pos) {
         eu = { lat: pos.coords.latitude, lng: pos.coords.longitude };
         botaoPerto.classList.remove('is-a-carregar');
         botaoPerto.classList.add('is-on');
         botaoPerto.setAttribute('aria-pressed', 'true');
         form.ordem.value = 'distancia';
         if (mapa) {
            if (marcaEu) marcaEu.remove();
            marcaEu = L.circleMarker([eu.lat, eu.lng], { radius: 8, color: '#0B3D2E', fillColor: '#F4B43E', fillOpacity: 1, weight: 3 }).addTo(mapa);
         }
         filtrar();
      }, function () {
         botaoPerto.classList.remove('is-a-carregar');
         avisar(t('Não foi possível obter a sua localização. Verifique as permissões do navegador.'));
         if (form.ordem.value === 'distancia') form.ordem.value = 'recomendados';
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
   }
   function avisar(msg) {
      var p = document.createElement('p');
      p.className = 'wm-aviso';
      p.setAttribute('role', 'status');
      p.textContent = msg;
      contador.parentNode.insertBefore(p, contador.nextSibling);
      setTimeout(function () { p.remove(); }, 6000);
   }
   if (botaoPerto) botaoPerto.addEventListener('click', function () {
      if (eu) {
         eu = null;
         botaoPerto.classList.remove('is-on');
         botaoPerto.setAttribute('aria-pressed', 'false');
         if (marcaEu) { marcaEu.remove(); marcaEu = null; }
         if (form.ordem.value === 'distancia') form.ordem.value = 'recomendados';
         filtrar();
      } else pedirLocalizacao();
   });

   // ---------- Painel de filtros ----------
   var painel = document.getElementById('wm-painel');
   var abrir = document.getElementById('wm-abrir-filtros');
   function painelAberto(sim) {
      if (!painel) return;
      painel.hidden = !sim;
      document.body.classList.toggle('wm-sem-scroll', sim);
      abrir.setAttribute('aria-expanded', sim ? 'true' : 'false');
      if (sim) painel.querySelector('.wm-painel-fechar').focus(); else abrir.focus();
   }
   if (abrir) abrir.addEventListener('click', function () { painelAberto(true); });
   if (painel) painel.addEventListener('click', function (e) { if (e.target.closest('[data-fechar-painel]')) painelAberto(false); });
   document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && painel && !painel.hidden) painelAberto(false); });

   function contarFiltros() {
      var n = form.querySelectorAll('.wm-painel input:checked').length + (form.preco_min.value ? 1 : 0) + (form.preco_max.value ? 1 : 0);
      var el = document.getElementById('wm-n-filtros');
      if (el) { el.hidden = !n; el.textContent = n; }
   }

   // Mapa no telemóvel
   var verMapa = document.getElementById('wm-ver-mapa');
   if (verMapa) verMapa.addEventListener('click', function () {
      var col = document.getElementById('wm-mapa-col');
      var aberto = col.classList.toggle('is-open');
      verMapa.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      verMapa.querySelector('span').textContent = aberto ? t('Ver lista') : t('Ver mapa');
      if (mapa) setTimeout(function () { mapa.invalidateSize(); }, 50);
   });

   // Caixas com o mesmo nome e valor (atalho e painel) ficam sempre iguais
   form.addEventListener('change', function (e) {
      var i = e.target;
      if (i.type === 'checkbox') {
         [].forEach.call(form.querySelectorAll('input[name="' + i.name + '"]'), function (o) { if (o !== i && o.value === i.value) o.checked = i.checked; });
      }
      if (i.name === 'ordem' && i.value === 'distancia' && !eu) { pedirLocalizacao(); return; }
      filtrar();
   });
   form.addEventListener('input', function (e) { if (e.target.type !== 'checkbox' && e.target.name !== 'ordem') filtrar(); });
   form.addEventListener('submit', function (e) { e.preventDefault(); filtrar(); });
   form.addEventListener('reset', function () { setTimeout(filtrar, 0); });
   lista.addEventListener('click', function (e) { if (e.target.closest('[data-limpar]')) { form.reset(); } });

   filtrar();
   if (params.get('ordem') === 'distancia') pedirLocalizacao();
})();
