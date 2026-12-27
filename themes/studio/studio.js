/* Тема «Студия» (гаражный постер): надстройка. Работает только при html.st; элементы не клонирует, обработчики index.html не трогает. */
(function(){
  if(window.__studioInit) return; window.__studioInit = true;
  var root = document.documentElement, base = "themes/studio/";
  try{ if(document.currentScript && document.currentScript.src) base = document.currentScript.src.replace(/[^\/]*$/, ""); }catch(e){}
  var mo = null, io = null, fxLoading = false, wasOn = false, raf = 0, sraf = 0;
  function $(s, r){ return (r || document).querySelector(s); }
  function on(){ return root.classList.contains("st"); }
  function fxOff(){ try{ return localStorage.getItem("napivo-fx") === "off"; }catch(e){ return false; } }
  function reduced(){ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function calm(){ var c = fxOff() || reduced(); if(root.classList.contains("st-calm") !== c) root.classList.toggle("st-calm", c); return c; }

  /* пыль на canvas (fx.js художника): подключаем сами, если ещё нет */
  function fxStart(){
    if(fxOff()) return;
    if(window.StudioFX){ try{ window.StudioFX.start(); }catch(e){} return; }
    if(fxLoading) return; fxLoading = true;
    var s = document.createElement("script"); s.src = base + "fx.js?v=2";
    s.onload = function(){ if(on() && window.StudioFX){ try{ window.StudioFX.start(); }catch(e){} } };
    s.onerror = function(){};
    document.head.appendChild(s);
  }
  function fxStop(){ if(window.StudioFX){ try{ window.StudioFX.stop(); }catch(e){} } }

  /* шапка-афиша: лента-стикер, строка про прайс, быстрые кнопки (иконки из sprite.svg) */
  function ic(id){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><use href="' + base + 'art/sprite.svg#' + id + '"/></svg>'; }
  function plural(n, a, b, c){ var m = n % 100, d = n % 10; return (m > 10 && m < 15) ? c : d === 1 ? a : (d > 1 && d < 5) ? b : c; }
  function counts(){
    var l = 0, f = 0;
    try{ (window.DATA || []).forEach(function(g){ g.items.forEach(function(it){
      var n = it.f.filter(function(x){ return typeof hiddenF === "function" ? !hiddenF(x) : true; }).length;
      if(n){ l++; f += n; } }); }); }catch(e){}
    return [l, f];
  }
  function toBar(cb){
    var bar = $(".bar"); if(!bar){ cb(); return; }
    var top = parseFloat(getComputedStyle(bar).top) || 0, y = bar.getBoundingClientRect().top;
    if(y > top + 2){ window.scrollTo({top: window.pageYOffset + y - top, behavior: "smooth"}); setTimeout(cb, 420); } else cb();
  }
  function build(){
    var hero = $("header.hero"), h1 = hero && $("h1", hero);
    if(!hero || !h1 || $(".st-sub", hero)) return;
    var c = counts(), tg = (window.CFG && CFG.telegram) || "kooot45";
    var box = document.createElement("div"); box.className = "st-x"; box.style.display = "contents";
    box.innerHTML = '<p class="st-sub st-x">Выбрал вкус, написал в Телеграм</p>' +
      (c[0] ? '<p class="st-stats st-x">В прайсе сейчас <b>' + c[0] + '</b> ' + plural(c[0], "линейка", "линейки", "линеек") + ' и <b>' + c[1] + '</b> ' + plural(c[1], "вкус", "вкуса", "вкусов") + '</p>' : "") +
      '<div class="st-quick st-x"><button class="st-q pri" type="button" data-q="menu">' + ic("ic-menu") + 'Разделы</button>' +
      '<button class="st-q" type="button" data-q="find">' + ic("ic-search") + 'Найти</button>' +
      '<a class="st-q" href="https://t.me/' + encodeURIComponent(tg) + '" target="_blank" rel="noopener">' + ic("ic-tg") + 'Написать</a></div>';
    h1.insertAdjacentElement("afterend", box);
    box.addEventListener("click", function(e){
      var b = e.target.closest && e.target.closest("[data-q]"); if(!b) return;
      var k = b.getAttribute("data-q");
      toBar(function(){
        if(k === "menu"){ var m = document.getElementById("menuBtn"); if(m) m.click(); }
        else { var q = document.getElementById("q"); if(q) q.focus(); }
      });
    });
  }

  /* появление карточек при прокрутке */
  function process(){
    raf = 0; if(!on()) return;
    var main = document.getElementById("main"); if(!main) return;
    var editing = document.body.classList.contains("editing"), q = document.getElementById("q"), i = 0;
    var list = main.querySelectorAll(".card:not([data-st]),.promo:not([data-st])");
    list.forEach(function(c){
      c.setAttribute("data-st", "1");
      if(editing || calm() || (q && q.value) || !io) return;
      c.style.setProperty("--sd", Math.min(i++, 4) * 60 + "ms");
      c.classList.add("st-pre"); io.observe(c);
    });
  }
  function sched(){ if(!raf) raf = requestAnimationFrame(process); }

  function onScroll(){
    sraf = 0; if(!on()) return;
    var bar = $(".bar"); if(!bar) return;
    var top = parseFloat(getComputedStyle(bar).top) || 0;
    bar.classList.toggle("st-stuck", bar.getBoundingClientRect().top <= top + 1 && window.pageYOffset > 40);
  }
  function sSched(){ if(!sraf) sraf = requestAnimationFrame(onScroll); }

  /* корзина: прыжок кнопки при смене счётчика; вспышка строки вкуса при добавлении */
  function watchFab(){
    var n = document.getElementById("fabN"), fab = document.getElementById("fab"); if(!n || !fab || n.__w) return; n.__w = 1;
    var prev = n.textContent;
    function upd(){
      var v = n.textContent; fab.classList.toggle("st-has", (parseInt(v, 10) || 0) > 0);
      if(v !== prev){ var up = (parseInt(v, 10) || 0) > (parseInt(prev, 10) || 0); prev = v; if(up){ fab.classList.remove("st-bump"); void fab.offsetWidth; fab.classList.add("st-bump"); } }
    }
    new MutationObserver(upd).observe(n, {childList: true, characterData: true, subtree: true}); upd();
    fab.addEventListener("animationend", function(e){ if(e.animationName === "stjump") fab.classList.remove("st-bump"); });
    document.addEventListener("click", function(e){
      if(!on()) return;
      var b = e.target.closest && e.target.closest("ul.fl .add"), li = b && b.closest("li");
      if(!li) return; li.classList.remove("st-flash"); void li.offsetWidth; li.classList.add("st-flash");
      setTimeout(function(){ li.classList.remove("st-flash"); }, 800);
    }, true);
  }

  function enable(){
    calm();
    if(!io && "IntersectionObserver" in window){
      io = new IntersectionObserver(function(es){
        es.forEach(function(e){
          if(!e.isIntersecting) return; var c = e.target; io.unobserve(c);
          c.classList.add("st-in"); c.classList.remove("st-pre");
          setTimeout(function(){ c.classList.remove("st-in"); c.style.removeProperty("--sd"); }, 1000);
        });
      }, {rootMargin: "0px 0px -5% 0px", threshold: .04});
    }
    build(); watchFab();
    if(!mo){
      var main = document.getElementById("main");
      mo = new MutationObserver(sched);
      if(main) mo.observe(main, {childList: true, subtree: true});
      new MutationObserver(function(){ sched(); sSched(); }).observe(document.body, {attributes: true, attributeFilter: ["class"]});
      window.addEventListener("scroll", sSched, {passive: true}); window.addEventListener("resize", sSched);
    }
    process(); onScroll(); fxStart();
  }
  function disable(){ fxStop(); }
  function sync(){ var o = on(); if(o === wasOn) return; wasOn = o; if(o) enable(); else disable(); }
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ["class"]});
  window.addEventListener("storage", function(e){ if(e.key === "napivo-fx" && on()){ calm(); if(fxOff()) fxStop(); else fxStart(); } });
  function init(){ sync(); }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
