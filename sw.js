const CACHE_NAME = 'usmle-step1-v1';
const ASSETS_TO_CACHE = [
  '.',
  'index.html',   // or your filename
  'manifest.json'
];

// Install event – cache core files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate event – clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch event – network-first for HTML, cache-first for others
self.addEventListener('fetch', event => {
  const { request } = event;
  // Only handle navigation requests (the main page) with network-first
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clonedResponse = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clonedResponse));
          return response;
        })
        .catch(() => {
          return caches.match(request).then(cached => cached || caches.match('.'));
        })
    );
  } else {
    // For other assets (images, etc.), try cache first, then network
    event.respondWith(
      caches.match(request).then(cached => {
        return cached || fetch(request).then(response => {
          if (response.ok) {
            const cloned = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, cloned));
          }
          return response;
        });
      })
    );
  }
});