// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const criticalCss = readFileSync(new URL('./public/css/critical.css', import.meta.url), 'utf8')

export default defineNuxtConfig({
  srcDir: 'app/',
  dir: {
    public: '../public'
  },
  modules: ['@nuxt/content'],
  compatibilityDate: '2025-07-15',
  sourcemap: {
    client: true,
    server: false
  },
  devtools: { enabled: false },
  hooks: {
    'nitro:build:before': async (nitro) => {
      const { minifyPublicCss } = await import('./scripts/minify-public-css.mjs')
      const generatedCssPath = resolve(process.cwd(), '.nuxt', 'generated-public-css')
      await minifyPublicCss(generatedCssPath)
      nitro.options.publicAssets.unshift({
        dir: generatedCssPath,
        baseURL: '/css'
      })
    }
  },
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
          href: '/images/mennullata-320.webp',
          imagesrcset: '/images/mennullata-320.webp 320w, /images/mennullata-480.webp 480w, /images/mennullata.webp 995w',
          imagesizes: '20vw',
          as: 'image',
          type: 'image/webp',
          fetchpriority: 'high'
        }
      ],
      noscript: [
        { children: '<link rel="stylesheet" href="/css/main.css">' }
      ]
    }
  }
})
