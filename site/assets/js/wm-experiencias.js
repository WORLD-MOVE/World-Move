/* Página Todas as experiências: filtros e resultados das levadas */
(function () {
   'use strict';
   var dados = window.WM_LEVADAS || [];
   var form = document.getElementById('wm-filtros');
   var lista = document.getElementById('wm-resultados');
   var contador = document.getElementById('wm-contador');
   if (!form || !lista) return;

   var t = function (s) { return window.wmT ? window.wmT(s) : s; };
   var params = new URLSearchParams(window.location.search);

   // Opções que dependem do catálogo (zonas e idiomas)
   function unicos(campo) {
      var vistos = {};
      dados.forEach(function (l) { [].concat(l[campo]).forEach(function (v) { vistos[v] = true; }); });
      return Object.keys(vistos).sort(function (a, b) { return a.localeCompare(b, 'pt'); });
   }
   function preencher(id, nome, valores) {
      var caixa = document.getElementById(id);
      if (!caixa) return;
      caixa.innerHTML = valores.map(function (v) {
         return '<label class="wm-check"><input type="checkbox" name="' + nome + '" value="' + v + '"> <span>' + v + '</span></label>';
      }).join('');
   }
   preencher('wm-f-zona', 'zona', unicos('zona'));
   preencher('wm-f-idioma', 'idioma', unicos('idiomas'));

   // Valores vindos da pesquisa da home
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

   function marcados(nome) {
      return [].slice.call(form.querySelectorAll('input[name="' + nome + '"]:checked')).map(function (i) { return i.value; });
   }
   function normal(s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
   }
   function temTodos(lista, pedidos) {
      return pedidos.every(function (p) { return lista.indexOf(p) !== -1; });
   }
   function temAlgum(lista, pedidos) {
      return !pedidos.length || pedidos.some(function (p) { return lista.indexOf(p) !== -1; });
   }

   function filtrar() {
      var q = normal(form.q.value);
      var zonas = marcados('zona');
      var tipos = marcados('tipo');
      var difs = marcados('dificuldade');
      var duracoes = marcados('duracao');
      var idiomas = marcados('idioma');
      var servicos = marcados('servico');
      var inclui = marcados('inclui');
      var destaques = marcados('destaque');
      var min = parseFloat(form.preco_min.value) || 0;
      var max = parseFloat(form.preco_max.value) || Infinity;

      var r = dados.filter(function (l) {
         if (q && normal(l.nome + ' ' + l.zona + ' ' + l.destaques.join(' ')).indexOf(q) === -1) return false;
         if (zonas.length && zonas.indexOf(l.zona) === -1) return false;
         if (tipos.length && tipos.indexOf(l.tipo) === -1) return false;
         if (difs.length && difs.indexOf(l.dificuldade) === -1) return false;
         if (duracoes.length && !duracoes.some(function (d) {
            return (d === 'curta' && l.horas <= 2) || (d === 'media' && l.horas > 2 && l.horas <= 4) || (d === 'longa' && l.horas > 4);
         })) return false;
         if (l.preco < min || l.preco > max) return false;
         if (!temAlgum(l.idiomas, idiomas)) return false;
         if (!temAlgum(l.servico, servicos)) return false;
         if (!temTodos(l.inclui, inclui)) return false;
         if (!temTodos(l.destaques, destaques)) return false;
         if (form.criancas.checked && !l.criancas) return false;
         if (form.sem_tuneis.checked && l.tuneis) return false;
         if (form.cancelamento.checked && !l.cancelamento) return false;
         return true;
      });

      var ordem = form.ordem.value;
      var peso = { 'Fácil': 1, 'Moderado': 2, 'Desafiante': 3 };
      r.sort(function (a, b) {
         if (ordem === 'preco-asc') return a.preco - b.preco;
         if (ordem === 'preco-desc') return b.preco - a.preco;
         if (ordem === 'duracao') return a.horas - b.horas;
         if (ordem === 'dificuldade') return peso[a.dificuldade] - peso[b.dificuldade];
         return 0;
      });
      desenhar(r);
   }

   function classeNivel(d) {
      return d === 'Fácil' ? 'is-facil' : d === 'Moderado' ? 'is-moderado' : 'is-desafiante';
   }
   function horas(h) {
      return String(h).replace('.', ',') + 'h';
   }
   function linkReserva(l) {
      var p = new URLSearchParams({ levada: l.slug });
      if (form.data.value) p.set('data', form.data.value);
      if (form.pessoas.value) p.set('pessoas', form.pessoas.value);
      return 'tour-checkout.html?' + p.toString();
   }

   function desenhar(r) {
      contador.textContent = r.length + ' ' + t(r.length === 1 ? 'experiência encontrada' : 'experiências encontradas');
      if (!r.length) {
         lista.innerHTML = '<div class="wm-vazio"><i class="fa-regular fa-person-hiking" aria-hidden="true"></i><p>' + t('Nenhuma experiência com estes filtros.') + '</p><button type="button" class="wm-link-btn" data-limpar>' + t('Limpar filtros') + '</button></div>';
         return;
      }
      lista.innerHTML = r.map(function (l) {
         var foto = l.img
            ? '<img src="assets/img/experiencias/' + l.img + '" width="720" height="400" loading="lazy" alt="' + l.nome + '">'
            : '<span class="wm-res-sem-foto" aria-hidden="true"><i class="fa-regular fa-mountains"></i></span>';
         var aviso = l.tuneis ? '<li><i class="fa-regular fa-flashlight" aria-hidden="true"></i> ' + t('Tem túneis: leve lanterna') + '</li>' : '';
         return '' +
            '<article class="wm-res">' +
            '<div class="wm-res-thumb">' + foto + '<span class="wm-res-zona"><i class="fa-regular fa-location-dot" aria-hidden="true"></i> ' + l.zona + '</span></div>' +
            '<div class="wm-res-body">' +
            '<div class="wm-res-top"><h3>' + l.nome + '</h3><p class="wm-res-preco"><small>' + t('Desde') + '</small> <strong>' + l.preco + ' €</strong> <small>' + t('por pessoa') + '</small></p></div>' +
            '<p class="wm-exp-meta"><span class="wm-exp-level ' + classeNivel(l.dificuldade) + '">' + l.dificuldade + '</span> · ' + horas(l.horas) + ' · ' + String(l.km).replace('.', ',') + ' km · ' + l.altitude + ' m · <span>' + l.percurso + '</span></p>' +
            '<p class="wm-res-desc">' + l.descricao + '</p>' +
            '<ul class="wm-res-tags">' +
            l.destaques.map(function (d) { return '<li>' + d + '</li>'; }).join('') +
            l.inclui.map(function (d) { return '<li class="is-inclui"><i class="fa-regular fa-check" aria-hidden="true"></i> ' + d + '</li>'; }).join('') +
            '</ul>' +
            '<details class="wm-res-mais"><summary>' + t('Mais informações') + '</summary>' +
            '<ul>' +
            '<li><i class="fa-regular fa-route" aria-hidden="true"></i> ' + '<span>' + t('Percurso') + '</span>: <span>' + l.percurso + '</span>, ' + String(l.km).replace('.', ',') + ' km</li>' +
            '<li><i class="fa-regular fa-mountain" aria-hidden="true"></i> ' + '<span>' + t('Altitude máxima') + '</span>: ' + l.altitude + ' m</li>' +
            '<li><i class="fa-regular fa-language" aria-hidden="true"></i> ' + '<span>' + t('Idiomas dos guias') + '</span>: ' + l.idiomas.join(', ') + '</li>' +
            '<li><i class="fa-regular fa-user-group" aria-hidden="true"></i> ' + '<span>' + t('Com') + '</span>: ' + l.servico.map(function (x) { return '<span>' + x + '</span>'; }).join(', ') + '</li>' +
            '<li><i class="fa-regular fa-child" aria-hidden="true"></i> ' + (l.criancas ? t('Adequado a crianças') : t('Não recomendado a crianças')) + '</li>' +
            '<li><i class="fa-regular fa-calendar-xmark" aria-hidden="true"></i> ' + (l.cancelamento ? t('Cancelamento grátis até 24h antes') : t('Sem cancelamento grátis')) + '</li>' +
            aviso +
            '</ul></details>' +
            '<div class="wm-res-acoes"><span class="wm-res-cert"><i class="fa-regular fa-shield-check" aria-hidden="true"></i> ' + t('Guias e agências certificados (RNAAT)') + '</span>' +
            '<a class="tp-btn" href="' + linkReserva(l) + '">' + t('Reservar') + ' <i class="fa-regular fa-arrow-right" aria-hidden="true"></i></a></div>' +
            '</div></article>';
      }).join('');
   }

   form.addEventListener('input', filtrar);
   form.ordem.addEventListener('change', filtrar);
   form.addEventListener('change', filtrar);
   form.addEventListener('submit', function (e) { e.preventDefault(); filtrar(); });
   function limpar() {
      form.reset();
      filtrar();
   }
   form.addEventListener('reset', function () { setTimeout(filtrar, 0); });
   lista.addEventListener('click', function (e) { if (e.target.closest('[data-limpar]')) limpar(); });

   // Filtros no telemóvel
   var abrir = document.getElementById('wm-abrir-filtros');
   if (abrir) {
      abrir.addEventListener('click', function () {
         var aberto = form.classList.toggle('is-open');
         abrir.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      });
   }

   filtrar();
})();
