// Offline support: every file of the app is cached on install, then served from the cache.
// tools/pwa/build_pwa.py fills in VERSION and FILES.
const VERSION = "dc598d49bd5f";
const CACHE = `vocabsolution-${VERSION}`;
const FILES = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "css/app.css",
 "js/access.js",
 "js/app.js",
 "js/content.js",
 "js/icons.js",
 "js/lock.js",
 "js/main.js",
 "js/share.js",
 "js/speech.js",
 "js/store.js",
 "js/ui.js",
 "js/util.js",
 "js/screens/exam.js",
 "js/screens/home.js",
 "js/screens/learn1.js",
 "js/screens/learn2.js",
 "js/screens/learn3.js",
 "js/screens/onboarding.js",
 "js/screens/profile.js",
 "js/screens/review.js",
 "content/collocation_mistakes.json",
 "content/collocations.json",
 "content/confused_pairs.json",
 "content/listening_words.json",
 "content/map_words.json",
 "content/mcq.json",
 "content/memory_hooks.json",
 "content/multiplying_words.json",
 "content/number_tips.json",
 "content/one_word.json",
 "content/paraphrases.json",
 "content/prefixes.json",
 "content/reading_passages.json",
 "content/root_families.json",
 "content/signposts.json",
 "content/spelling_traps.json",
 "content/suffixes.json",
 "content/synonyms_antonyms.json",
 "content/word_analysis.json",
 "content/writing.json",
 "fonts/hind_siliguri_bold.ttf",
 "fonts/hind_siliguri_regular.ttf",
 "fonts/hind_siliguri_semibold.ttf",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vocabsolution-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    return fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
  }));
});
