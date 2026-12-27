/* Студия (гаражный постер): тихая пыль на canvas, без свечений. window.StudioFX = {start(), stop(), running} */
(function () {
  'use strict';
  var COLS = ['215,255,58', '242,237,228', '242,237,228', '255,224,170'];
  var W = 0, H = 0, dpr = 1, cv = null, ctx = null, raf = 0, on = false, parts = [];
  var last = 0, fadeT = 0, mq = null;

  function disabled() {
    try { return localStorage.getItem('napivo-fx') === 'off'; } catch (e) { return false; }
  }
  function reduced() { return !!(mq && mq.matches); }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function spawn(p, init) {
    p.c = Math.random() < .35 ? 0 : Math.random() < .8 ? 1 : 3;
    p.x = rnd(0, W);
    p.y = init ? rnd(0, H) : H + rnd(6, 60);
    p.r = rnd(.7, 2.1);
    p.vy = rnd(5, 16);
    p.a = rnd(.12, .34);
    p.vx = rnd(-3, 3);
    p.ph = rnd(0, 6.28); p.sp = rnd(.15, .5); p.sw = rnd(6, 22);
    return p;
  }

  function count() {
    var n = Math.round(W * H / 60000);
    return Math.max(12, Math.min(25, n));
  }

  function build() {
    var n = count();
    parts.length = 0;
    for (var i = 0; i < n; i++) parts.push(spawn({}, true));
  }

  function resize() {
    if (!cv) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (!on || reduced()) draw(0, 0);
  }

  function draw(dt, t) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (dt) {
        p.y -= p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.sp + p.ph) * p.sw * .2) * dt;
        if (p.y < -10 || p.x < -10 || p.x > W + 10) spawn(p, false);
      }
      var edge = Math.min(1, Math.max(0, (H - p.y) / (H * .12)), Math.max(0, p.y) / (H * .2));
      ctx.fillStyle = 'rgba(' + COLS[p.c] + ',' + (p.a * edge).toFixed(3) + ')';
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
  }

  function tick(now) {
    if (!on) return;
    raf = requestAnimationFrame(tick);
    var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    draw(dt, now / 1000);
  }

  function loop() {
    if (raf || !on || document.hidden || reduced()) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function onVis() { if (document.hidden) halt(); else loop(); }
  function onMq() { if (reduced()) { halt(); draw(0, 0); } else loop(); }
  function onStorage(e) { if (e.key === 'napivo-fx' && e.newValue === 'off') api.stop(); }

  var api = {
    get running() { return on; },
    start: function () {
      if (on || disabled()) return;
      if (!mq && window.matchMedia) mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (!cv) {
        cv = document.getElementById('studioFx');
        if (!cv) {
          cv = document.createElement('canvas');
          cv.id = 'studioFx';
          cv.setAttribute('aria-hidden', 'true');
          document.body.insertBefore(cv, document.body.firstChild);
        }
        ctx = cv.getContext('2d');
        if (!ctx) { cv = null; return; }
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:0;transition:opacity .6s ease';
      }
            clearTimeout(fadeT);
      on = true;
      cv.style.display = 'block';
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('storage', onStorage);
      document.addEventListener('visibilitychange', onVis);
      if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
      requestAnimationFrame(function () { if (on && cv) cv.style.opacity = '1'; });
      if (reduced()) draw(0, 0); else loop();
    },
    stop: function () {
      if (!on) return;
      on = false;
      halt();
      window.removeEventListener('resize', resize);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVis);
      if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }
      if (cv) {
        cv.style.opacity = '0';
        fadeT = setTimeout(function () { if (!on && cv) cv.style.display = 'none'; }, 700);
      }
    }
  };
  window.StudioFX = api;
})();
