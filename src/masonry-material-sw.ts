/// <reference lib="webworker" />

import { createHandlerBoundToURL, getCacheKeyForURL, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { createPartialResponse } from 'workbox-range-requests';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision: string | null }> };

// Safari и другие браузеры могут запрашивать MP4 по частям (Range).
registerRoute(
  ({ url, request }) =>
    url.href === new URL('masonry-material-default-video.mp4', self.registration.scope).href &&
    request.headers.has('range'),
  async ({ request }) => {
    const video = await matchPrecache(request.url);
    return video ? createPartialResponse(request, video) : fetch(request);
  },
);

precacheAndRoute(self.__WB_MANIFEST);

// В сборке Pages вложенные маршруты BrowserRouter открываются из кеша приложения.
const appIndexUrl = new URL('index.html', self.registration.scope).href;
if (getCacheKeyForURL(appIndexUrl)) {
  registerRoute(new NavigationRoute(createHandlerBoundToURL(appIndexUrl)));
}

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
