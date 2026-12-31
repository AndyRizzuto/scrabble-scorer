/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const commit = () => {
  try {
    return execSync('git rev-parse --short=7 HEAD').toString().trim();
  } catch {
    return 'unknown';
  }
};

// https://vitejs.dev/config/
export default defineConfig({
  base: '/scrabble-scorer/',
  // Shown by src/components/Version.tsx
  define: { __BUILT_AT__: JSON.stringify(new Date().toISOString()), __COMMIT__: JSON.stringify(commit()) },
  // Set base for GitHub Pages deployment
  plugins: [react(), VitePWA({
    // Updates download in the background, then src/utils/appUpdate.ts reloads the app when it's idle
    registerType: 'autoUpdate',
    injectRegister: 'script-defer',
    // Without skipWaiting an update waits until every open tab is closed
    workbox: { skipWaiting: true, globPatterns: ['**/*.{js,css,html,svg,png,txt}'], globIgnores: ['404.html'] },
    manifest: {
      id: '/scrabble-scorer/',
      name: 'SKOREBORED',
      short_name: 'SKOREBORED',
      description: 'Check Scrabble words at the table',
      display: 'standalone',
      background_color: '#eff6ff',
      theme_color: '#2c3e50',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    }
  })],
  server: {
    port: 3000,
    open: true
  },
  test: {
    environment: 'jsdom',
    globals: true // lets Testing Library clean up between tests
  }
});
