import { releaseOptions } from './scripts/pilot-build.ts';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode, command }) => {
  const pilot = mode === 'private-release';
  if (pilot && command !== 'build') throw new Error('El piloto solo se compila para Hosting HTTPS.');
  const options = pilot ? releaseOptions(false) : null;
  return {
    ...(pilot && { build: { outDir: 'dist-private' } }),

    define: { __BUILD_ID__: JSON.stringify(process.env.GASTOS_BUILD_ID ?? 'local') },
    plugins: [
      react(),
      ...(pilot ? [{
        name: 'pilot-web-config',
        transformIndexHtml() {
          return [{ tag: 'script', attrs: { type: 'application/json', id: 'pilot-config' }, children: JSON.stringify(options), injectTo: 'head' as const }];
        },
      }] : []),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['icons/*.png', 'icons/app.svg'],
        manifest: {
          id: '/',
          name: 'Gastos compartidos',
          short_name: 'Gastos',
          description: pilot ? 'Gastos, abonos y balances de tus viajes compartidos.' : 'Base de demostración de gastos compartidos. Sin datos reales.',
          lang: 'es',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#f7f7f5',
          theme_color: '#146347',
          icons: [
            { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          clientsClaim: true,
          globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/__/],
          cleanupOutdatedCaches: true,
          // Only the build's public shell is cached. No runtime/Firebase caching.
          runtimeCaching: [],
        },
        devOptions: { enabled: false },
      }),
    ],
  };
});
