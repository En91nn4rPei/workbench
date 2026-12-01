/* 个人日常工作台 · Service Worker
 * 策略：页面「网络优先」（保证每次拿到最新版本，断网时回落缓存）；
 *      图标等静态资源「缓存优先」（离线秒开）。
 * 版本升级时修改 CACHE 名称即可让旧缓存自动失效。 */
var CACHE = 'workbench-v2.3';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  var isPage = url.pathname.endsWith('/index.html') ||
               url.pathname.endsWith('/workbench') ||
               url.pathname.endsWith('/workbench/');
  if (isPage) {
    // 网络优先，断网用缓存
    e.respondWith(
      fetch(e.request).then(function (r) {
        if (r && r.status === 200) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        }
        return r;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
  } else {
    // 缓存优先
    e.respondWith(
      caches.match(e.request).then(function (r) {
        return r || fetch(e.request);
      })
    );
  }
});
