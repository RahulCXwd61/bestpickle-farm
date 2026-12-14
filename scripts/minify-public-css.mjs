import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { transform } from 'lightningcss'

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

export async function minifyPublicCss(outputDir) {
    const sourceCss = readFileSync(resolve(root, 'public/css/main.css'))
    const { code } = transform({
        filename: 'main.css',
        code: sourceCss,
        minify: true,
    })

    mkdirSync(outputDir, { recursive: true })
    writeFileSync(resolve(outputDir, 'site.min.css'), code)

    console.log(`Minified /css/site.min.css: ${sourceCss.length} -> ${code.length} bytes`)
}
