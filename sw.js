/*
  SERVICE WORKER: makes the app work offline (same approach as the Rep gym app).

  1. When installed, it saves a copy of every app file and every crest.
  2. When the app asks for a file, it tries the internet first (so you always get the
     newest version) and saves that copy.
  3. With no signal, or after 3 seconds, it answers from the saved copy instead.
*/

const CACHE = "kickoff-v10"; // change this name to throw away all saved copies
const WAIT_MS = 3000;

// The app's own files. Add any new file here.
const APP_FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/teams.js",
  "js/app.js",
  "img/icons/icon-180.png",
  "img/icons/icon-192.png",
  "img/icons/icon-512.png",
];

// Load the team list so we know which crests to save.
importScripts("js/teams.js");
const CRESTS = TEAMS.map((team) => `img/crests/${team.id}.png`);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled([...APP_FILES, ...CRESTS].map((file) => cache.add(new Request(file, { cache: "no-cache" })))))
  );
  self.skipWaiting(); // use the new version straight away
});

self.addEventListener("activate", (event) => {
  // Delete saved copies from older versions (other CACHE names).
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const fromNetwork = fetch(request, { cache: "no-cache" }).then((response) => {
    if (response.ok) cache.put(request, response.clone()); // keep the saved copy fresh
    return response;
  });

  // Whichever comes first: the internet's answer, or 3 seconds passing.
  const timeout = new Promise((resolve) => setTimeout(resolve, WAIT_MS, "timeout"));
  try {
    const result = await Promise.race([fromNetwork, timeout]);
    if (result !== "timeout") return result;
  } catch (error) {
    // No internet at all: fall through to the saved copy.
  }

  const saved = await cache.match(request, { ignoreSearch: true });
  if (saved) return saved;
  return fromNetwork; // nothing saved: keep waiting for the internet
}
