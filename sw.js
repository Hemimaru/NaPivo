/* Офлайн-режим сайта «На пиво».
   Страница и prices.js: сначала сеть (чтобы прайс всегда был свежий), если сети нет или она слишком медленная, берётся сохранённая копия.
   Фото, иконки и шрифты: из сохранённой копии, в фоне обновляются. Все фото докачиваются в фоне после показа страницы.
   GitHub API и таблицу Google (правки прайса, синхронизация) не трогаем. */
var V = "napivo-v5";   // поднимать при замене фото, чтобы устройства скачали новые
var SHELL = ["./", "index.html", "fonts/manrope.woff", "fonts/unbounded.woff", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "prices.js"];

self.addEventListener("install", function(e){
  e.waitUntil((async function(){
    var c = await caches.open(V);
    await Promise.all(SHELL.map(function(u){ return c.add(new Request(u, {cache: "reload"})).catch(function(){}); }));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== V; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

/* Фото докачиваются в фоне после показа страницы (страница шлёт сообщение "warm" при каждом заходе).
   Что уже сохранено, пропускается, поэтому недокачанное продолжается при следующем заходе. */
/* Ежедневная очистка: страница шлёт "clean" при первом заходе после полуночи (по времени телефона).
   Удаляется всё, кроме фото и шрифтов, и страница с прайсом скачиваются заново. Фото обновляются сами, если на сайте изменились. */
self.addEventListener("message", function(e){
  if(e.data !== "clean") return;
  e.waitUntil((async function(){
    try{
      var c = await caches.open(V), ks = await c.keys();
      await Promise.all(ks.filter(function(r){ return !/\/(img|fonts)\//.test(new URL(r.url).pathname); }).map(function(r){ return c.delete(r); }));
      await Promise.all(SHELL.filter(function(u){ return !/^fonts\//.test(u); }).map(function(u){ return c.add(new Request(u, {cache: "reload"})).catch(function(){}); }));
    }catch(err){}
  })());
});

var warming = false, paused = false;
/* Пока вы что-то делаете на сайте (меню, редактор), докачка фото ждёт, чтобы ваши действия шли первыми */
self.addEventListener("message", function(e){ if(e.data === "pause") paused = true; else if(e.data === "resume") paused = false; });
self.addEventListener("message", function(e){
  if(e.data !== "warm" || warming) return;
  warming = true;
  e.waitUntil((async function(){
    try{
      var c = await caches.open(V), names = {};
      var t = await (await c.match("prices.js")).text();
      t.split("\n").forEach(function(l){
        if(/^\s*##(?!#)/.test(l)){ var f = (l.replace(/^\s*##\s*/, "").split("|")[3] || "").trim(); if(f) names[f] = 1; }
      });
      var keys = Object.keys(names).map(encodeURI);
      async function run(list, n){
        async function worker(){
          while(list.length){
            while(paused) await new Promise(function(r){ setTimeout(r, 400); });
            var u = list.shift();
            try{ if(!(await c.match(u))) await c.add(new Request(u)); }catch(err){}
          }
        }
        var w = []; for(var k = 0; k < n; k++) w.push(worker());
        await Promise.all(w);
      }
      await run(keys.map(function(n){ return "img/" + n; }), 2);
      try{ for(var hv of ["img/hero-ny.mp4","img/hero-v14.mp4"]) if(!(await c.match(hv))){ var vr = await fetch(hv); if(vr && vr.status === 200) await c.put(hv, vr); } }catch(err){}
    }catch(err){}
    warming = false;
  })());
});

async function netFirst(q, u){
  var c = await caches.open(V), scope = self.registration.scope;
  var key = q.mode === "navigate" ? scope : new URL(u.pathname, u.origin).href;
  try{
    var r = await Promise.race([fetch(q, {cache: "no-cache"}), new Promise(function(_, no){ setTimeout(no, 2500); })]);
    if(r && r.ok) c.put(key, r.clone());
    return r;
  }catch(err){
    var m = await c.match(key);
    if(!m && q.mode === "navigate") m = await c.match(scope + "index.html");
    return m || Response.error();
  }
}

async function swr(q){
  var c = await caches.open(V), m = await c.match(q, {ignoreSearch: true});
  var n = fetch(q).then(function(r){ if(r && (r.ok || r.type === "opaque")) c.put(q, r.clone()); return r; }).catch(function(){ return null; });
  return m || (await n) || Response.error();
}

/* Ролик: если он уже сохранён, отдаём из кэша (в том числе кусками по Range, как требует видео); если нет, пусть браузер грузит сам */
async function videoFromCache(q, u){
  try{
    var c = await caches.open(V), m = await c.match(new URL(u.pathname, u.origin).href);
    if(m){
      var b = await m.blob(), size = b.size, rg = q.headers.get("range"), type = m.headers.get("content-type") || "video/mp4";
      var mt = rg && /^bytes=(\d*)-(\d*)$/.exec(rg);
      if(mt){
        var a = mt[1] === "" ? Math.max(0, size - parseInt(mt[2], 10)) : parseInt(mt[1], 10);
        var z = mt[1] === "" || mt[2] === "" ? size - 1 : Math.min(parseInt(mt[2], 10), size - 1);
        if(a >= size || a > z) return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + size}});
        return new Response(b.slice(a, z + 1), {status: 206, headers: {"Content-Type": type, "Content-Length": String(z - a + 1), "Content-Range": "bytes " + a + "-" + z + "/" + size, "Accept-Ranges": "bytes"}});
      }
      return new Response(b, {status: 200, headers: {"Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes"}});
    }
  }catch(err){}
  return fetch(q);
}

self.addEventListener("fetch", function(e){
  var q = e.request;
  if(q.method !== "GET") return;
  var u = new URL(q.url);
  var own = u.origin === self.location.origin, font = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if(!own && !font) return;
  if(own && /\.mp4$/i.test(u.pathname)){ e.respondWith(videoFromCache(q, u)); return; }   /* ролик: из сохранённой копии, с частичными ответами (Range) */
  if(own && q.headers.has("range")) return;
  if(own && (q.mode === "navigate" || /\/(prices\.js|index\.html)$/.test(u.pathname))) e.respondWith(netFirst(q, u));
  else e.respondWith(swr(q));
});
