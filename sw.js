/* CAD to Career offline support. Learning state remains in browser localStorage. */
const CACHE = 'cad-to-career-offline-v15';
const ASSETS = ['/', '/index.html', '/course-ui.js', '/study.css', '/styles.css', '/graduation.js', '/reviews.js', '/workshop.js', '/resources/workshop/freecad-pad.jpg', '/resources/workshop/freecad-pocket.jpg', '/resources/workshop/librecad-center.jpg', '/resources/workshop/librecad-pattern.jpg', '/resources/workshop/plate-complete.FCStd', '/resources/workshop/plate-complete.dxf', '/resources/workshop/plate-complete.step', '/resources/workshop/plate-complete.stl', '/resources/workshop/plate-start.FCStd', '/resources/workshop/plate-start.dxf', '/drawing-view.js', '/workshop.css', '/practice-feedback.js', '/qr.js', '/social-auth.js', '/portfolio-ui.js', '/app.js', '/assistant.js', '/data.js', '/practice-projects.js', '/expanded-curriculum.js', '/lesson-guides.js', '/cloud-config.js', '/cloud.js', '/icon.svg', '/manifest.webmanifest', '/privacy.html', '/terms.html', '/resources/cad-wordmark.svg', '/resources/mounting-plate.svg', '/resources/technical-references.html', '/resources/phone-to-desktop-roadmap.md', '/resources/project-1-brief.md', '/resources/project-2-brief.md', '/resources/project-3-brief.md', '/resources/project-4-brief.md', '/resources/project-5-brief.md'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && (response.type === 'basic' || response.type === 'default')) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});

