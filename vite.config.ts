import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Kotoba Deck Studio',
        short_name: 'Kotoba',
        description:
          'Học tiếng Nhật và tiếng Anh giao tiếp với deck tự soạn, lưu trên máy.',
        lang: 'vi',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#0c0b09',
        background_color: '#0c0b09',
        icons: [
          {
            src: '/icons/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,wasm,png,webmanifest}'],
        globIgnores: ['kuromoji/**'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /\/kuromoji\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kuromoji',
              expiration: { maxEntries: 20 },
            },
          },
        ],
      },
    }),
  ],
});
