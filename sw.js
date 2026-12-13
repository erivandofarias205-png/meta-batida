
const CACHE_NAME = 'vende-mais-app-v2';

const APP_FILES = [
  '/',
  '/index.html',
  '/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES))
  );

  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      caches.keys().then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      ),
      self.clients.claim()
    ])
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.includes('/rest/v1/') ||
    url.pathname.includes('/auth/v1/')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(event.request)
    )
  );
});

// RECEBER NOTIFICAÇÕES PUSH
self.addEventListener('push', event => {
  let dados = {};

  try {
    dados = event.data ? event.data.json() : {};
  } catch (erro) {
    dados = {
      title: 'VENDE+',
      body: event.data ? event.data.text() : 'Você tem uma nova notificação.'
    };
  }

  const titulo = dados.title || 'VENDE+';
  const opcoes = {
    body: dados.body || 'Você tem uma nova notificação.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: {
      url: dados.url || '/'
    },
    vibrate: [200, 100, 200],
    tag: dados.tag || 'vende-mais-notificacao',
    renotify: true
  };

  event.waitUntil(
    self.registration.showNotification(titulo, opcoes)
  );
});

// ABRIR O VENDE+ AO TOCAR NA NOTIFICAÇÃO
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const destino = new URL(
    event.notification.data?.url || '/',
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clientes => {
      for (const cliente of clientes) {
        if (cliente.url.startsWith(self.location.origin)) {
          return cliente.navigate(destino).then(() => cliente.focus());
        }
      }

      return self.clients.openWindow(destino);
    })
  );
});
