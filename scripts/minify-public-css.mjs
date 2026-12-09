import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { transform } from 'lightningcss'
import { PurgeCSS } from 'purgecss'

const root = process.cwd()
const sourceCss = readFileSync(resolve(root, 'public/css/main.css'))
const homeContent = [
    'app/app.vue',
    'app/pages/index.vue',
    'app/components/AppHeader.vue',
    'app/components/HeroSection.vue',
    'app/components/SiteCursorLabel.vue',
    'app/components/SiteTransition.vue',
    'app/components/SiteFruitLoaderIntro.vue',
    'app/components/SiteJarFlight.vue',
    'app/plugins/page-transition.client.ts',
    'app/composables/usePageTransition.ts',
].map((file) => resolve(root, file))

export async function minifyPublicCss(outputCss) {
    const minifiedMain = transform({
        filename: 'main.css',
        code: sourceCss,
        minify: true,
    }).code

    const [purgedHome] = await new PurgeCSS().purge({
        content: homeContent,
        css: [{ raw: sourceCss.toString('utf8') }],
        safelist: {
            standard: [/^is-/],
        },
    })

    const minifiedHome = transform({
        filename: 'home.css',
        code: Buffer.from(purgedHome.css),
        minify: true,
    }).code

    mkdirSync(outputCss, { recursive: true })
    const outputCssSubdirectory = resolve(outputCss, 'css')
    mkdirSync(outputCssSubdirectory, { recursive: true })
    writeFileSync(resolve(outputCssSubdirectory, 'main.css'), minifiedMain)
    writeFileSync(resolve(outputCss, 'home.css'), minifiedHome)

    console.log(`Minified /css/main.css: ${sourceCss.length} -> ${minifiedMain.length} bytes`)
    console.log(`Generated /home.css: ${minifiedHome.length} bytes`)
}
