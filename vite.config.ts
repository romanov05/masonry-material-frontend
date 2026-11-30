import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mkcert from 'vite-plugin-mkcert';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command, mode, isPreview }) => {
  const pages = mode === 'pages';
  const lan = mode === 'lan' && command === 'serve' && !isPreview;
  const keyFile = new URL('./cert.key', import.meta.url);
  const certFile = new URL('./cert.crt', import.meta.url);
  const hasLocalCertificate = lan && existsSync(keyFile) && existsSync(certFile);

  return {
    base: '/masonry-material-frontend/',
    plugins: [
      react(),
      // При наличии cert.key и cert.crt Vite использует сертификат из команд методички.
      ...(lan && !hasLocalCertificate ? [mkcert()] : []),
      VitePWA({
        disable: !pages && !lan,
        registerType: 'autoUpdate',
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'masonry-material-sw.ts',
        injectRegister: null,
        devOptions: { enabled: lan, type: 'module' },
        injectManifest: {
          globPatterns: ['**/*.{html,js,css,png,mp4}'],
          // В офлайн-версию входит существующий видеоролик из лабораторной № 6.
          maximumFileSizeToCacheInBytes: 25 * 1024 * 1024,
        },
        manifest: {
          id: './',
          name: 'Кладочные материалы',
          short_name: 'Кладка',
          lang: 'ru',
          start_url: './',
          scope: './',
          display: 'standalone',
          background_color: '#f4f4f4',
          theme_color: '#217b00',
          icons: [
            { src: './pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: './pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: './pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
      {
        name: 'masonry-material-pages-router',
        apply: (_, env) => pages && env.command === 'build',
        writeBundle({ dir = 'dist' }) {
          // GitHub Pages отдаёт этот HTML при открытии вложенного маршрута напрямую.
          copyFileSync(resolve(dir, 'index.html'), resolve(dir, '404.html'));
        },
      },
    ],
    server: {
      port: 5173,
      strictPort: lan,
      host: lan ? '0.0.0.0' : undefined,
      https: hasLocalCertificate ? {
        key: readFileSync(keyFile),
        cert: readFileSync(certFile),
      } : undefined,
      proxy: pages ? undefined : {
        '^/api(?:/|$)': { target: 'http://127.0.0.1:3000', changeOrigin: true },
        '/masonry-material-media/': { target: 'http://127.0.0.1:9000', changeOrigin: true },
      },
    },
  };
});
