/* 휘의 포켓몬 사진기 & 배틀 — 서비스워커 (오프라인 + 버전 자동 갱신)
 * ▶ 다음 배포 때는 아래 CACHE 문자열만 바꾸면(예: v4.2) 새 캐시로 자동 교체되고 옛 캐시는 지워진다.
 * ▶ 같은 폴더 상대경로만 사용 (외부 통신 0건). */
const CACHE = 'hui-pokemon-pwa-v6.5.1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(url)))) // 일부 실패해도 설치는 진행
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                                  // GET 만 처리
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;                   // 같은 origin 만 처리, 나머지는 그냥 통과
  event.respondWith(
    fetch(req)                                                       // 네트워크 우선(network-first)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>                                                   // 오프라인 → 캐시
        caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html').then((r) => r || Response.error());
          return Response.error();
        })
      )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
