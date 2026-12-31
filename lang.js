// OpenMetaphysics: one language switch for every page.
// The language is in the URL (?lang=zh | ?lang=en), so a shared link opens in the language it was read in.
// Without it, the last choice on this device is used, then English. Text pairs: data-en / data-zh.
(function () {
  'use strict';
  var KEY = 'openmetaphysics-lang';
  var button = document.getElementById('langBtn');
  var lang = new URLSearchParams(location.search).get('lang');
  if (lang !== 'zh' && lang !== 'en') {
    try { lang = localStorage.getItem(KEY); } catch (e) { /* storage blocked: use the default */ }
  }

  function withLang(href) {
    var url = new URL(href, location.href);
    url.searchParams.set('lang', lang);
    return url.pathname + url.search + url.hash;
  }

  function show(next) {
    lang = next === 'zh' ? 'zh' : 'en';
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant-HK' : 'en';
    document.querySelectorAll('[data-en]').forEach(function (el) { el.textContent = el.getAttribute('data-' + lang); });
    document.querySelectorAll('a[href^="/"]').forEach(function (a) { a.setAttribute('href', withLang(a.getAttribute('href'))); });
    button.textContent = lang === 'zh' ? 'EN' : '繁中';
    button.lang = lang === 'zh' ? 'en' : 'zh-Hant-HK';
  }

  button.addEventListener('click', function () {
    show(lang === 'zh' ? 'en' : 'zh');
    history.replaceState(null, '', withLang(location.href));
    try { localStorage.setItem(KEY, lang); } catch (e) { /* the URL still carries it */ }
  });
  show(lang);
})();
