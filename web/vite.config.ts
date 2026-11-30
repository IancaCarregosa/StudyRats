import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": quando sai versão nova, o app mostra o aviso "Atualizar" (ver PwaUpdatePrompt)
      registerType: 'prompt',
      includeAssets: [
        'favicon.ico',
        'apple-touch-icon-180x180.png',
        'topo.svg',
        'mascot.png',
      ],
      manifest: {
        id: '/',
        name: 'Study Rats',
        short_name: 'Study Rats',
        description: 'Registre seus estudos com fotos, mantenha a sequência e dispute o ranking com os amigos.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F8F6FC',
        theme_color: '#F8F6FC',
        categories: ['education', 'productivity'],
        screenshots: [
          {
            src: '/screenshots/mobile.png',
            sizes: '390x844',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Tela do app no celular',
          }
        ],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // guarda o "esqueleto" do app para abrir mesmo sem internet
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
        // ficam de fora do que é guardado no aparelho: fontes de alfabetos que o app não usa
        // e a imagem de origem dos ícones
        globIgnores: ['**/*{cyrillic,greek,vietnamese,arabic,hebrew}*.woff2', '**/icon-source.png'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // avatares e capas de grupo (buckets públicos do Supabase):
            // mostra a cópia guardada na hora e atualiza em segundo plano
            urlPattern: /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'supabase-public-images',
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 14 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Nada mais do Supabase é guardado: login, dados e fotos de estudo (privadas)
          // sempre vão para a rede.
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})