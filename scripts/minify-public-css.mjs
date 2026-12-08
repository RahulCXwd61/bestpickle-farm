import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'
import { PurgeCSS } from 'purgecss'

// Nitro's public output directory depends on the deploy preset:
// the Netlify preset writes to `dist/`, the default node preset to `.output/public/`.
const candidateDirectories = [
    '../dist/css/',
    '../.output/public/css/',
].map(path => new URL(path, import.meta.url))

const outputDirectory = candidateDirectories.find(directory => existsSync(new URL('main.css', directory)))

if (!outputDirectory) {
    throw new Error(
        `Could not find built css/main.css in any of:\n${candidateDirectories.map(directory => fileURLToPath(directory)).join('\n')}`,
    )
}

const stylesheetPath = new URL('main.css', outputDirectory)
const homeStylesheetPath = new URL('home.css', outputDirectory)
const source = await readFile(stylesheetPath)
const homeContent = [
    '../app/app.vue',
    '../app/pages/index.vue',
    '../app/components/AppHeader.vue',
    '../app/components/HeroSection.vue',
    '../app/components/SiteCursorLabel.vue',
    '../app/components/SiteTransition.vue',
    '../app/components/SiteFruitLoaderIntro.vue',
    '../app/components/SiteJarFlight.vue',
].map(path => fileURLToPath(new URL(path, import.meta.url)))

const [purgedHomeCss] = await new PurgeCSS().purge({
    content: homeContent,
    css: [{ raw: source.toString('utf8'), extension: 'css' }],
    safelist: {
        standard: [
            'html',
            'body',
            ':root',
            /^banner-/,
            /^header-/,
            /^is-/,
            /^language-/,
            /^logo-/,
            /^menu-/,
            /^nav-/,
            /^navbar-/,
            /^toggle-/,
        ],
    },
})

if (!purgedHomeCss) {
    throw new Error('PurgeCSS did not produce the home stylesheet')
}

const homeResult = transform({
    filename: 'home.css',
    code: Buffer.from(purgedHomeCss.css),
    minify: true,
})
const mainResult = transform({
    filename: 'main.css',
    code: source,
    minify: true,
})

const warnings = [...homeResult.warnings, ...mainResult.warnings]
if (warnings.length > 0) {
    throw new Error(`CSS minification warnings:\n${warnings.map(warning => warning.message).join('\n')}`)
}

await Promise.all([
    writeFile(stylesheetPath, mainResult.code),
    writeFile(homeStylesheetPath, homeResult.code),
])
console.log(`Minified /css/main.css: ${source.length} -> ${mainResult.code.length} bytes`)
console.log(`Generated /css/home.css: ${purgedHomeCss.css.length} -> ${homeResult.code.length} bytes`)
