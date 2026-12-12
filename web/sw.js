// Offline support. On install, saves the app and all 66 books (about 4 MB).
// App files are network-first, so a refresh always picks up edits;
// Bible files are cache-first, since they never change.
// Bump VERSION when the Bible files change, to replace the cached copies.
const VERSION = "v8";
const SHELL = `shell-${VERSION}`;
const BIBLE = `bible-${VERSION}`;

const SHELL_FILES = [
  "./", "index.html", "app.css", "manifest.webmanifest",
  "js/app.js", "js/books.js", "js/reference.js", "js/vod.js", "js/bible.js", "js/store.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
  "fonts/eb-garamond.woff2", "fonts/cormorant-garamond.woff2", "fonts/source-sans-3.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await (await caches.open(SHELL)).addAll(SHELL_FILES);
      const files = await (await fetch("bible/index.json")).json();
      await (await caches.open(BIBLE)).addAll(files.map((f) => `bible/${encodeURIComponent(f)}`));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL, BIBLE];
      for (const key of await caches.keys()) if (!keep.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  if (new URL(req.url).pathname.includes("/bible/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            if (res.ok) caches.open(BIBLE).then((c) => c.put(req, copy));
            return res;
          })
      )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(SHELL).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html")))
  );
});
