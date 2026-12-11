import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false, // já temos public/manifest.webmanifest configurado
      includeAssets: ['icons/icon-v3-192.png', 'icons/icon-v3-512.png', 'icons/icon-v3-maskable-512.png', 'icons/apple-touch-v3.png', 'icons/favicon-v3.svg'],
      workbox: {
        // versão nova entra na hora (sem esperar o aluno fechar o app de vez)
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,svg,woff2}'],
        // cópia antiga das capas fica só no servidor, não vai pro celular do aluno
        globIgnores: ['capas-originais-backup/**', 'det/**'], // fotos/áudios do simulador DET: baixados só quando usados
        runtimeCaching: [
          {
            // Conteúdo de lições/materiais: usa cache se já visitou antes,
            // atualiza em segundo plano quando online
            urlPattern: /^https:\/\/kockwinynfpaenxmzagu\.supabase\.co\/rest\/v1\/(materiais_aula|exercicios)/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'ff-conteudo-cache' },
          },
          {
            // Capas dos livros
            urlPattern: /\/capas\/.*\.(png|jpg)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'ff-capas-cache', expiration: { maxEntries: 20 } },
          },
          {
            // Fontes do Google Fonts
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'ff-fontes-cache' },
          },
        ],
      },
    }),
  ],
})
