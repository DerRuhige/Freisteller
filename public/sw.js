/* Freisteller – Service Worker
   App-Shell: network-first (Updates kommen sofort durch, Offline-Fallback).
   Modelldateien: werden beim ersten Lauf NICHT angetastet – sie laufen genau
   so wie ohne Service Worker. Erst wenn sie sicher im Cache liegen (Kopie im
   Hintergrund nach dem ersten Lauf), werden sie von dort bedient. So kann der
   Worker einen frischen Modell-Fetch nie scheitern lassen.
   Schriften: cache-first. */

const SHELL = 'freisteller-shell-v4';
const RUNTIME = 'freisteller-runtime-v3';
const SHELL_ASSETS = [
  './',
  './app.js',
  './app.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];
const MODEL_HOST = 'staticimgly.com';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const knownCached = new Set();
let warmStarted = false;
async function warm() {
  if (warmStarted) return;
  warmStarted = true;
  try {
    const cache = await caches.open(RUNTIME);
    for (const request of await cache.keys()) knownCached.add(request.url);
  } catch {}
}
warm();

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== SHELL && key !== RUNTIME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
      .catch(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  /* Teilen-Ziel: das Betriebssystem schickt das Bild per POST hierher.
     Wir legen es in den Cache und leiten mit ?share=1 in die App. */
  if (request.method === 'POST' && request.mode === 'navigate') {
    event.respondWith(handleShare(request));
    return;
  }

  if (request.method !== 'GET') return;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.hostname === MODEL_HOST) {
    if (!knownCached.has(request.url)) {
      scheduleBackgroundCache(request.url);
      return; // unberührt lassen – kein respondWith, kein Risiko
    }
    event.respondWith(fromCache(request));
    return;
  }

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(handle(request, true));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(handle(request, false));
  }
});

/* Geteiltes Bild entgegennehmen, zwischenspeichern und in die App weiterleiten. */
async function handleShare(request) {
  const target = new URL('./', self.location.origin).href;
  try {
    const form = await request.formData();
    const file = form.get('image');
    if (file && typeof file === 'object' && 'size' in file && file.size > 0) {
      const cache = await caches.open(RUNTIME);
      await cache.put(
        '/shared-image',
        new Response(file, { headers: { 'Content-Type': file.type || 'image/png' } })
      );
      return Response.redirect(`${target}?share=1`, 303);
    }
  } catch {}
  return Response.redirect(target, 303);
}

/* Modell: nur aus dem Cache bedienen; wenn der Match doch fehlschlägt,
   fällt die Anfrage auf den normalen Fetch zurück. */
async function fromCache(request) {
  try {
    const cached = await caches.match(request);
    if (cached) return cached;
  } catch {}
  return fetch(request);
}

/* Kopiert eine im ersten Lauf geladene Datei nachträglich aus dem
   HTTP-Cache in den dauerhaften Cache – ohne die laufende Anfrage zu stören. */
const backgroundTimers = new Set();
function scheduleBackgroundCache(url) {
  if (backgroundTimers.has(url)) return;
  backgroundTimers.add(url);
  setTimeout(() => {
    backgroundTimers.delete(url);
    (async () => {
      const response = await fetch(url);
      if (response.ok) {
        const cache = await caches.open(RUNTIME);
        await cache.put(url, response);
        knownCached.add(url);
      }
    })().catch(() => {});
  }, 5000);
}

/* App-Shell: Netz zuerst, Cache als Fallback. Schriften: Cache zuerst. */
async function handle(request, cacheFirstMode) {
  const cacheName = cacheFirstMode ? RUNTIME : SHELL;
  let cached = null;
  try {
    cached = await caches.match(request);
  } catch {
    cached = null;
  }
  if (cacheFirstMode && cached) return cached;

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      caches
        .open(cacheName)
        .then((cache) => cache.put(request, response.clone()))
        .catch(() => {});
    }
    return response;
  } catch (error) {
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch {
      throw error;
    }
  }
}
