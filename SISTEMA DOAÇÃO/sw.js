/*
  Guarda as páginas no tablet para o sistema continuar funcionando sem internet.
  Depois que a página abre uma vez com internet, tudo fica salvo no aparelho.

  Ao publicar uma nova versão do site, troque o número da VERSAO abaixo
  (ex.: v2 -> v3) para o tablet baixar os arquivos novos.
*/
const VERSAO = 'hqc-v1';

const ARQUIVOS = [
  './',
  'index.html',
  'inicio.html',
  'painel-grupos.html',
  'painel-sorteio.html',
  'manifest.webmanifest',
  'assets/style.css',
  'assets/app.js',
  'assets/admin.js',
  'assets/patrocinadores.js',
  'assets/logo.png',
  'assets/icone-192.png',
  'assets/icone-512.png',
  'logos/andre-nava.png',
  'logos/andressa-strapasson.png',
  'logos/atual-adesivos.png',
  'logos/brasao-salto-do-lontra.png',
  'logos/cara-de-crianca.png',
  'logos/clinica-amior.png',
  'logos/clinica-belle.png',
  'logos/cresol.svg',
  'logos/domini-studio.png',
  'logos/educa-mais.png',
  'logos/laboratorio-vida.png',
  'logos/orvyn.png',
  'logos/paranamed.png',
  'logos/radio-independencia.png',
  'logos/sicredi.svg',
  'logos/uninter.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Responde com o que está salvo e, se houver internet, atualiza em segundo plano.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSAO).then(async cache => {
      const salvo = await cache.match(req, { ignoreSearch: true });
      const daRede = fetch(req).then(resp => {
        if (resp && resp.ok) cache.put(req, resp.clone());
        return resp;
      }).catch(() => salvo);
      return salvo || daRede;
    })
  );
});
