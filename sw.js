// Rede primeiro; sem internet, usa a última cópia.
const CACHE = 'metas-v10';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'app.js', 'dados.js', 'ui.js', 'painel.js', 'perfil.js', 'temas.js', 'nuvem.js', 'calculos.js', 'financas.js', 'acesso.js', 'script-gmail.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
