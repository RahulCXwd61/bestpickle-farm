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

const contactsContent = [
    'app/app.vue',
    'app/pages/contacts.vue',
    'app/components/AppHeader.vue',
    'app/components/SiteCursorLabel.vue',
    'app/components/SiteTransition.vue',
    'app/components/SiteJarFlight.vue',
    'app/components/SiteFruitLoaderIntro.vue',
    'app/plugins/page-transition.client.ts',
    'app/plugins/scroll-animations.client.ts',
    'app/composables/useCursorLabel.ts',
    'app/composables/usePageTransition.ts',
    'app/utils/fruitMotifs.ts',
    'app/utils/fruitPhysics.ts',
    'app/utils/loaderFruitPhysics.ts',
    'app/utils/loaderFruits.ts',
    'app/utils/uniqueSvgMarkup.ts',
].map((file) => resolve(root, file))

async function minifyPurgedCss(content, filename) {
    const [purged] = await new PurgeCSS().purge({
        content,
        css: [{ raw: sourceCss.toString('utf8') }],
        safelist: {
            standard: [/^is-/],
        },
    })

    return transform({
        filename,
        code: Buffer.from(purged.css),
        minify: true,
    }).code
}

export async function minifyPublicCss(outputCss) {
    const minifiedMain = transform({
        filename: 'main.css',
        code: sourceCss,
        minify: true,
    }).code

    const minifiedHome = await minifyPurgedCss(homeContent, 'home.css')
    const minifiedContacts = await minifyPurgedCss(contactsContent, 'contacts.css')

    mkdirSync(outputCss, { recursive: true })
    const outputCssSubdirectory = resolve(outputCss, 'css')
    mkdirSync(outputCssSubdirectory, { recursive: true })
    writeFileSync(resolve(outputCssSubdirectory, 'main.css'), minifiedMain)
    writeFileSync(resolve(outputCss, 'home.css'), minifiedHome)
    writeFileSync(resolve(outputCss, 'contacts.css'), minifiedContacts)

    console.log(`Minified /css/main.css: ${sourceCss.length} -> ${minifiedMain.length} bytes`)
    console.log(`Generated /home.css: ${minifiedHome.length} bytes`)
    console.log(`Generated /contacts.css: ${minifiedContacts.length} bytes`)
}
