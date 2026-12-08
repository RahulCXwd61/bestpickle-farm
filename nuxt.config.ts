// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFileSync } from 'node:fs'

const criticalCss = readFileSync(new URL('./public/css/critical.css', import.meta.url), 'utf8')

export default defineNuxtConfig({
  srcDir: 'app/',
  dir: {
    public: '../public'
  },
  modules: ['@nuxt/content'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: {
    head: {
      htmlAttrs: {
        lang: 'en'
      },
      meta: [
        {
          name: 'description',
          content: 'Discover handcrafted Sicilian pantry specialties from BESTPICKLE Farm, including artisan pestos, preserves, and traditional Italian delicacies.'
        }
      ],
      style: [
        { children: criticalCss }
      ],
      link: [
        { rel: 'preload', href: '/fonts/ivymode.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
        { rel: 'preload', href: '/fonts/ivystyle-regular.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
        { rel: 'preload', href: '/fonts/ivystyle-bold.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
        {
          rel: 'preload',
          href: '/images/onions-320.webp',
          imagesrcset: '/images/onions-320.webp 320w, /images/onions-480.webp 480w, /images/onions.webp 995w',
          imagesizes: '20vw',
          as: 'image',
          type: 'image/webp',
          fetchpriority: 'high'
        },
        {
          rel: 'stylesheet',
          href: '/css/main.css',
          media: 'print',
          onload: "this.media='all'"
        }
      ],
      noscript: [
        { children: '<link rel="stylesheet" href="/css/main.css">' }
      ]
    }
  }
})
