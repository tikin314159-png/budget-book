/*
 * ネットワーク優先の Service Worker。つながる間は必ず最新を使い、
 * つながらないときだけ、前回読み込んだものを表示する。
 */
const CACHE = 'portal-v1'
const HOME = self.registration.scope

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(HOME, { cache: 'reload' }))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      // 同じドメインで公開している別のアプリのキャッシュには触れない
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('portal-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function networkFirst(request, key) {
  const cache = await caches.open(CACHE)
  try {
    // 画面本体は、ブラウザ側に残った古いHTMLを使わないよう毎回確認する
    const response = await (request.mode === 'navigate' ? fetch(request.url, { cache: 'no-cache' }) : fetch(request))
    // 保存に失敗しても（容量不足など）、表示は続ける
    if (response.status === 200) await cache.put(key, response.clone()).catch(() => {})
    return response
  } catch (error) {
    const cached = await cache.match(key)
    if (cached) return cached
    throw error
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  // GASや天気など外部との通信（合言葉を含む）には関わらず、保存もしない
  if (request.method !== 'GET' || !request.url.startsWith(HOME)) return
  event.respondWith(networkFirst(request, request.mode === 'navigate' ? HOME : request))
})
