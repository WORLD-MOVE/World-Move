/* Home: carrossel "As Melhores Experiências" com as ofertas do catálogo */
(function () {
   'use strict';
   var trilho = document.getElementById('wm-ofertas');
   var dados = window.WM_LEVADAS || [];
   if (!trilho || !dados.length) return;
   var t = function (s) { return window.wmT ? window.wmT(s) : s; };
   function num(n) { return String(n).replace('.', ','); }
   function classeNivel(d) { return d === 'Fácil' ? 'is-facil' : d === 'Moderado' ? 'is-moderado' : 'is-desafiante'; }

   // As mais procuradas com fotografia primeiro
   var escolha = dados.filter(function (l) { return l.img; })
      .sort(function (a, b) { return b.procura - a.procura; })
      .slice(0, 10);

   trilho.innerHTML = escolha.map(function (l, i) {
      var o = l.ofertas[0];
      var tag = l.promo
         ? '<span class="wm-oferta-tag is-promo"><i class="fa-regular fa-arrow-trend-down" aria-hidden="true"></i> <span>' + t('Promoção') + '</span> -' + l.promo + '%</span>'
         : (i < 4 ? '<span class="wm-oferta-tag is-procura"><i class="fa-regular fa-fire" aria-hidden="true"></i> <span>' + t('Mais procurada') + '</span></span>' : '<span class="wm-oferta-tag is-cert"><i class="fa-regular fa-shield-check" aria-hidden="true"></i> <span>' + t('Guias certificados') + '</span></span>');
      var extra = l.cancelamento ? t('Cancelamento grátis') : '<span>' + o.transporte + '</span>';
      return '' +
         '<a class="wm-oferta-card" href="experiencias.html?q=' + encodeURIComponent(l.nome) + '">' +
         '<div class="wm-oferta-foto"><img src="assets/img/experiencias/' + l.img + '" width="720" height="480" loading="lazy" alt="' + l.nome + '">' + (l.pr ? '<span class="wm-res-pr">' + l.pr + '</span>' : '') + '</div>' +
         '<div class="wm-oferta-corpo">' +
         '<h3>' + l.nome + '</h3>' +
         '<p class="wm-oferta-zona">' + l.zona + '</p>' +
         '<p class="wm-exp-meta"><span class="wm-exp-level ' + classeNivel(l.dificuldade) + '">' + l.dificuldade + '</span> · ' + num(l.horas) + 'h · ' + num(l.km) + ' km</p>' +
         '<div class="wm-oferta-tagwrap">' + tag + '</div>' +
         '<p class="wm-oferta-fonte"><span>' + o.parceiro + '</span></p>' +
         '<p class="wm-oferta-valor">' + (o.precoAntigo ? '<s>' + o.precoAntigo + ' €</s> ' : '') + '<strong>' + o.preco + ' €</strong> <small>' + t('por pessoa') + '</small></p>' +
         '<p class="wm-oferta-extra">' + extra + '</p>' +
         '<span class="wm-oferta-ir" aria-hidden="true"><i class="fa-regular fa-chevron-right"></i></span>' +
         '</div></a>';
   }).join('');

   // Setas do carrossel
   var setas = document.querySelectorAll('[data-seta]');
   function atualizar() {
      var fim = trilho.scrollWidth - trilho.clientWidth - 4;
      setas.forEach(function (b) {
         var d = +b.getAttribute('data-seta');
         b.hidden = d < 0 ? trilho.scrollLeft <= 4 : trilho.scrollLeft >= fim;
      });
   }
   setas.forEach(function (b) {
      b.addEventListener('click', function () {
         trilho.scrollBy({ left: +b.getAttribute('data-seta') * trilho.clientWidth * 0.9, behavior: 'smooth' });
      });
   });
   trilho.addEventListener('scroll', atualizar, { passive: true });
   window.addEventListener('resize', atualizar);
   atualizar();
})();
