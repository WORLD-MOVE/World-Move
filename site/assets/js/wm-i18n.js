/*
 * Idiomas da World Move.
 * O texto original das páginas está em português de Portugal. Para outro idioma,
 * carrega assets/js/i18n/<código>.js, que traz um dicionário "texto em português" -> tradução,
 * e troca os textos da página (e os que aparecem depois, como resultados de filtros).
 * A escolha fica guardada no navegador.
 */
(function () {
   'use strict';
   var CHAVE = 'wm-lang';
   var BASE = 'pt-PT';
   var CODIGOS = { 'pt-PT': 'PT', 'pt-BR': 'BR', en: 'EN', es: 'ES', fr: 'FR', de: 'DE', it: 'IT', pl: 'PL', uk: 'UK', ru: 'RU', ar: 'AR', hi: 'HI', bn: 'BN', ne: 'NE', zh: 'ZH', ja: 'JA', ko: 'KO' };
   var RTL = { ar: true };
   var ATRIBUTOS = ['placeholder', 'aria-label', 'alt', 'title'];
   var IGNORAR = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };

   var idioma = BASE;
   try { idioma = localStorage.getItem(CHAVE) || BASE; } catch (e) { /* sem armazenamento */ }
   if (!CODIGOS[idioma]) idioma = BASE;

   var dicionario = null;
   function chave(s) { return s.replace(/\s+/g, ' ').trim(); }
   function traduz(s) {
      if (!dicionario || !s) return s;
      var k = chave(s);
      return Object.prototype.hasOwnProperty.call(dicionario, k) ? dicionario[k] : s;
   }
   window.wmT = traduz;

   function traduzTexto(no) {
      var original = no.nodeValue;
      var k = chave(original);
      if (!k || !Object.prototype.hasOwnProperty.call(dicionario, k)) return;
      var inicio = original.match(/^\s*/)[0];
      var fim = original.match(/\s*$/)[0];
      no.nodeValue = inicio + dicionario[k] + fim;
   }
   function traduzElemento(el) {
      for (var i = 0; i < ATRIBUTOS.length; i++) {
         var v = el.getAttribute && el.getAttribute(ATRIBUTOS[i]);
         if (v) {
            var k = chave(v);
            if (Object.prototype.hasOwnProperty.call(dicionario, k)) el.setAttribute(ATRIBUTOS[i], dicionario[k]);
         }
      }
   }
   function traduzArvore(raiz) {
      if (!dicionario || !raiz) return;
      if (raiz.nodeType === 3) { traduzTexto(raiz); return; }
      if (raiz.nodeType !== 1 || IGNORAR[raiz.nodeName] || raiz.closest('[data-no-translate]')) return;
      traduzElemento(raiz);
      var andar = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
         acceptNode: function (n) {
            if (n.nodeType === 1) return (IGNORAR[n.nodeName] || n.hasAttribute('data-no-translate')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
            return NodeFilter.FILTER_ACCEPT;
         }
      });
      var n;
      while ((n = andar.nextNode())) {
         if (n.nodeType === 3) traduzTexto(n); else traduzElemento(n);
      }
   }

   function aplicar() {
      document.documentElement.lang = idioma;
      document.documentElement.dir = RTL[idioma] ? 'rtl' : 'ltr';
      if (idioma === BASE || !dicionario) return;
      document.title = document.title.split(' – ').map(traduz).join(' – ');
      traduzArvore(document.body);
      new MutationObserver(function (mudancas) {
         mudancas.forEach(function (m) {
            m.addedNodes.forEach(function (n) { traduzArvore(n); });
         });
      }).observe(document.body, { childList: true, subtree: true });
   }

   // Seletor de idioma no cabeçalho
   function iniciarSeletor() {
      var botoes = document.querySelectorAll('.wm-lang-btn');
      botoes.forEach(function (botao) {
         var lista = document.getElementById(botao.getAttribute('aria-controls'));
         var codigo = botao.querySelector('[data-wm-lang-code]');
         if (codigo) codigo.textContent = CODIGOS[idioma];
         if (!lista) return;
         lista.querySelectorAll('[data-lang]').forEach(function (a) {
            if (a.getAttribute('data-lang') === idioma) a.setAttribute('aria-current', 'true');
            a.addEventListener('click', function (e) {
               e.preventDefault();
               var novo = a.getAttribute('data-lang');
               try { localStorage.setItem(CHAVE, novo); } catch (err) { /* sem armazenamento */ }
               window.location.reload();
            });
         });
         function fechar() { lista.hidden = true; botao.setAttribute('aria-expanded', 'false'); }
         botao.addEventListener('click', function (e) {
            e.stopPropagation();
            var abrir = lista.hidden;
            lista.hidden = !abrir;
            botao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
         });
         document.addEventListener('click', function (e) { if (!lista.contains(e.target)) fechar(); });
         document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
      });
   }

   window.wmI18nCarregar = function (codigo, dados) {
      if (codigo !== idioma) return;
      dicionario = {};
      Object.keys(dados).forEach(function (k) { dicionario[chave(k)] = dados[k]; });
      aplicar();
   };

   function iniciar() {
      iniciarSeletor();
      if (idioma === BASE) { aplicar(); return; }
      var s = document.createElement('script');
      var atual = document.currentScript || document.querySelector('script[src*="wm-i18n.js"]');
      var versao = atual && atual.src.indexOf('?') > -1 ? atual.src.slice(atual.src.indexOf('?')) : '';
      s.src = 'assets/js/i18n/' + idioma + '.js' + versao;
      s.onerror = function () { aplicar(); };
      document.body.appendChild(s);
   }
   if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
