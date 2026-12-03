// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  modules: ['@nuxt/ui', '@pinia/nuxt'],
  // keep @nuxt/icon's endpoint out of /api, which belongs to the backend
  icon: { localApiEndpoint: '/_nuxt_icon' },
  // dev only: forward /api to the local backend (production uses Vercel rewrites)
  nitro: {
    devProxy: {
      '/api': { target: 'http://localhost:5005/api', changeOrigin: true }
    }
  },
  app: {
    head: {
      title: 'Pokémon Dictionary',
      meta: [
        { name: 'description', content: 'An Experimental Pokémon Elementary Guide' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon-24.png' },
        { rel: 'apple-touch-icon', sizes: '512x512', href: '/apple-touch-icon.png' }
      ]
    }
  }
})