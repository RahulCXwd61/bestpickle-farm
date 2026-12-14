<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useCursorLabel } from '~/composables/useCursorLabel'
import { measureJarRect, useJarFlight } from '~/composables/usePageTransition'
import { getFruitMotifMarkup, type FruitMotifKey } from '~/utils/fruitMotifs'

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const jarFlight = useJarFlight()
const isJarFlying = computed(() => !!(jarFlight.value && !jarFlight.value.landed))

interface ProductDetail {
    slug: string
    title: string
    titleHtml: string
    category: string
    categoryHref: string
    jarImage: string
    labelImage: string
    quote: string
    ingredients: string
    allergens: string
    tips: string
    weights: string[]
    shelfLife: string
    gallery: string[]
}

const allProducts: Record<string, ProductDetail> = {
    caponata: {
        slug: 'caponata',
        title: 'Sicilian Caponata',
        titleHtml: 'Sicilian <br>Caponata',
        category: 'Ambrosia',
        categoryHref: '/buttery#salati',
        jarImage: '/images/onions.webp',
        labelImage: '/images/baroque.avif',
        quote: 'A vibrant Sicilian caponata crafted with tender roasted vegetables, tangy vinegar, capers, and olives—layered with deep savory-sweet balance for everyday tables and special gatherings.',
        ingredients: 'Ingredients: Peppers, aubergines, celery, sunflower oil, onion, carrots, green olives (olives, salt, antioxidant: ascorbic acid, acidity regulator: citric acid), sugar, capers (capers, salt), white wine vinegar (contains sulfites), sundried tomato (tomato, salt), black pepper.',
        allergens: 'May contain: Gluten, soy, milk, mustard, sesame, other nuts, lupin, peanuts.',
        tips: 'Great to open a meal or brighten up a spread. Spoon it over crusty toasted bread, pair it with aged or fresh cheeses like Ragusano DOP, mature Sicilian Pecorino, or ricotta salata, or serve alongside grilled meats and fresh fish.',
        weights: ['190g', '1.5kg', '2.5kg'],
        shelfLife: '35 months',
        gallery: [
            '/images/ajUFio1P9HI4Ut67_Frame76_result.auto_format_2Ccompress_w_2400.webp',
            '/images/caponata-third.webp',
            '/images/ajUFiY1P9HI4Ut66_Frame73_result.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    smeraldo: {
        slug: 'smeraldo',
        title: 'Emerald — Pistachio Pesto',
        titleHtml: 'Emerald <br>Pistachio Pesto',
        category: 'Ambrosia',
        categoryHref: '/buttery#salati',
        jarImage: '/images/pear.webp',
        labelImage: '/images/emerald.avif',
        quote: 'An authentic Sicilian emerald: intense, aromatic, and rich in culinary tradition.',
        ingredients: 'Ingredients: Sicilian pistachio 60%, extra virgin olive oil, salt, black pepper.',
        allergens: 'May contain: tree nuts, peanuts',
        tips: 'Excellent for seasoning pasta dishes such as busiate or trofie, or as a savory spread on toasted crusty bread.',
        weights: ['190g', '1.5kg'],
        shelfLife: '24 months',
        gallery: [
            '/images/ajQIBo1P9HI4UseH_Frame69_result.auto_format_2Ccompress_w_2400.webp',
            '/images/smeraldo-third.webp',
            '/images/ajQLq41P9HI4Ush6_Frame70_result.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    pestorosso: {
        slug: 'pestorosso',
        title: 'Pesto Red — Ibleo',
        titleHtml: 'Pesto Red <br>Ibleo',
        category: 'Ambrosia',
        categoryHref: '/buttery#salati',
        jarImage: '/images/gelsi-neri.webp',
        labelImage: '/images/pesto-red.avif',
        quote: 'Sun-kissed tomatoes and fragrant Mediterranean basil blended to perfection.',
        ingredients: 'Ingredients: sun-dried tomatoes, extra virgin olive oil, almonds, basil, garlic, salt, chili pepper.',
        allergens: 'Contains: almonds. May contain: other tree nuts',
        tips: 'Pair with penne or fusilli, or spoon over bruschetta with fresh ricotta.',
        weights: ['190g', '1.5kg'],
        shelfLife: '24 months',
        gallery: [
            '/images/ajQV9Y1P9HI4Ustm_Frame72_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajQS0Y1P9HI4Uspw_Frame71_result.auto_format_2Ccompress_w_2400.webp',
            '/images/pestorosso-third.webp',
        ],
    },
    cipolla: {
        slug: 'cipolla',
        title: 'Sweet and Sour Onions',
        titleHtml: 'Sweet &amp; Sour <br>Onions',
        category: 'Ambrosia',
        categoryHref: '/buttery#salati',
        jarImage: '/images/caponata.webp',
        labelImage: '/images/onion.avif',
        quote: 'Delicate caramelized onions with a sublime sweet and sour balance.',
        ingredients: 'Ingredients: red onions, white wine vinegar, sugar, extra virgin olive oil, sea salt.',
        allergens: 'Contains: sulfites',
        tips: 'A marvelous accompaniment to aged cheeses, roasted pork, or artisan burgers.',
        weights: ['190g', '1.5kg'],
        shelfLife: '36 months',
        gallery: [
            '/images/ajUoYI1P9HI4Uupo_cipollainagrodolce_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajUlb41P9HI4Uunk_cipolla_result.auto_format_2Ccompress_w_2400.webp',
            '/images/cipolla-third.webp',
        ],
    },
    marmellata_arancia: {
        slug: 'marmellata_arancia',
        title: 'Sliced Orange Marmalade',
        titleHtml: 'Sliced Orange <br>Marmalade',
        category: 'Sweet',
        categoryHref: '/buttery#marmellate',
        jarImage: '/images/mennullata.webp',
        labelImage: '/images/oranges.avif',
        quote: 'Whole slices of fragrant Sicilian sun-ripened oranges in candied citrus nectar.',
        ingredients: 'Ingredients: Sicilian oranges with peel, sugar, lemon juice.',
        allergens: 'Gluten free. No allergens',
        tips: 'Enjoy on breakfast brioches, with creamy goat cheese, or inside baked crostata.',
        weights: ['240g'],
        shelfLife: '36 months',
        gallery: [
            '/images/air0fqlQnVZVEOYX_picnic5_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajEkDo1P9HI4UkEk_Frame61_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajEl5Y1P9HI4UkHB_marmellatemix_result.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    fregole_bacche: {
        slug: 'fregole_bacche',
        title: 'Strawberry and Goji Berry',
        titleHtml: 'Strawberry &amp; <br>Goji Berry',
        category: 'Sweet',
        categoryHref: '/buttery#marmellate',
        jarImage: '/images/smeralda.webp',
        labelImage: '/images/strawberries.avif',
        quote: 'Juicy summer strawberries elevated by antioxidant-rich goji berries.',
        ingredients: 'Ingredients: strawberries 65%, goji berries 10%, sugar, lemon juice.',
        allergens: 'Gluten free',
        tips: 'Ideal for cheesecakes, Greek yogurt, or morning sourdough toast.',
        weights: ['240g'],
        shelfLife: '36 months',
        gallery: [
            '/images/ajFeBY1P9HI4Uk7c_fregole_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajFfs41P9HI4Uk-6_fragola_result.auto_format_2Ccompress_w_2400.webp',
            '/images/664zaXjoQbPGKTY_frgola_cornetto_result-1ybmupj.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    smeralda: {
        slug: 'smeralda',
        title: 'Pistachio Spread Cream',
        titleHtml: 'Pistachio Spread <br>Cream',
        category: 'Gourmet Spreads',
        categoryHref: '/buttery#creme',
        jarImage: '/images/strawberry.webp',
        labelImage: '/images/spread-pista.avif',
        quote: 'Silky, velvety, and irresistibly rich sweet pistachio cream.',
        ingredients: 'Ingredients: Sicilian pistachio 45%, sugar, vegetable oils, skimmed milk powder.',
        allergens: 'Contains: pistachio, milk. May contain: other tree nuts',
        tips: 'Spread generously on warm croissants, crepes, or spoon straight from the jar.',
        weights: ['200g'],
        shelfLife: '18 months',
        gallery: [
            '/images/ajvwJVbRV8_Qf00p_Frame82.auto_format_2Ccompress_w_2400.webp',
            '/images/ajvwRFbRV8_Qf00x_Frame80.auto_format_2Ccompress_w_2400.webp',
            '/images/ajvweVbRV8_Qf01H_Frame84.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    gelsi_neri: {
        slug: 'gelsi_neri',
        title: 'Black Mulberry Jam',
        titleHtml: 'Black <br>Mulberry Jam',
        category: 'Sweet',
        categoryHref: '/buttery#marmellate',
        jarImage: '/images/red-pesto.webp',
        labelImage: '/images/berries.avif',
        quote: 'The soul of Sicilian summer granita captured in an exquisite artisanal preserve.',
        ingredients: 'Ingredients: black mulberries 75%, brown sugar, fresh lemon juice.',
        allergens: 'Gluten free',
        tips: 'Perfect with mild goat cheeses, panna cotta, or authentic Sicilian brioche col tuppo.',
        weights: ['240g'],
        shelfLife: '36 months',
        gallery: [
            '/images/e3VqDaPbhLfXzKj5_Frame92_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ffQO1FgRVMbKZGFI_gelsi_2_result.auto_format_2Ccompress_w_2400.webp',
            '/images/berries-three.webp',
        ],
    },
    mennulata: {
        slug: 'mennulata',
        title: 'Spread of Almond',
        titleHtml: 'Spread of <br>Almond',
        category: 'Gourmet Spreads',
        categoryHref: '/buttery#creme',
        jarImage: '/images/orange.webp',
        labelImage: '/images/almond.avif',
        quote: 'A sweet tribute to the legendary Avola almonds: smooth, noble, and fragrant.',
        ingredients: 'Ingredients: Sicilian almonds 40%, sugar, cocoa butter, sunflower oil, milk.',
        allergens: 'Contains: almonds, milk',
        tips: 'Sublime filling for pastries, layered cakes, or enjoyed with fresh seasonal fruit.',
        weights: ['240g'],
        shelfLife: '18 months',
        gallery: [
            '/images/ajvwJVbRV8_Qf00p_Frame82.auto_format_2Ccompress_w_2400.webp',
            '/images/ajv3OFbRV8_Qf1CD_mennullaata_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajv3sVbRV8_Qf1DQ_Frame85_result.auto_format_2Ccompress_w_2400.webp',
        ],
    },
    pera_cannella: {
        slug: 'pera_cannella',
        title: 'Pears and Cinnamon',
        titleHtml: 'Pears and Cinnamon',
        category: 'Sweet',
        categoryHref: '/buttery#marmellate',
        jarImage: '/images/smeraldo.webp',
        labelImage: '/images/peru.avif',
        quote: 'Sweet ripe pears infused with warm spicy Ceylon cinnamon notes.',
        ingredients: 'Ingredients: pears 70%, cane sugar, Ceylon cinnamon 1%, lemon juice.',
        allergens: 'Gluten free',
        tips: 'Exceptional when paired with Gorgonzola, Pecorino, or warm buttered waffles.',
        weights: ['240g'],
        shelfLife: '36 months',
        gallery: [
            '/images/ajFmOY1P9HI4UlFg_pera_result.auto_format_2Ccompress_w_2400.webp',
            '/images/ajFk9o1P9HI4UlD1_pera.auto_format_2Ccompress_w_2400.webp',
            '/images/ajEl5Y1P9HI4UkHB_marmellatemix_result.auto_format_2Ccompress_w_2400.webp',
        ],
    },
}

const otherProductsList: Array<{
    id: string
    title: string
    bg: string
    pattern: FruitMotifKey
    href: string
    img: string
}> = [
    { id: 'smeraldo', title: 'Pistachio Pesto', bg: '#E6FFC7', pattern: 'pistachio', href: '/buttery/smeraldo', img: '/images/aiRE7geQX7-eW8Ku_smaraldo_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'pestorosso', title: 'Iblean Red Pesto', bg: '#F8C8D0', pattern: 'tomato', href: '/buttery/pestorosso', img: '/images/aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'cipolla', title: 'Sweet and Sour Onions', bg: '#FFE9D7', pattern: 'onion', href: '/buttery/cipolla', img: '/images/aiRFeQeQX7-eW8Kx_cipollsa_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'marmellata_arancia', title: 'Orange Marmalade', bg: '#FFE9D7', pattern: 'orange', href: '/buttery/marmellata_arancia', img: '/images/aiHjEweQX7-eWwIw_Frame42_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'fregole_bacche', title: 'Strawberry and Goji Berry', bg: '#FFC6B8', pattern: 'strawberry', href: '/buttery/fregole_bacche', img: '/images/aiHltAeQX7-eWwJL_fragole_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'smeralda', title: 'Pistachio Cream', bg: '#E6FFC7', pattern: 'pistachio', href: '/buttery/smeralda', img: '/images/aj0umFbRV8_Qf4LH_aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'gelsi_neri', title: 'Extra Black Mulberry Jam', bg: '#D7DEF2', pattern: 'mulberry', href: '/buttery/gelsi_neri', img: '/images/aiHkXgeQX7-eWwI5_gelsineri_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'mennulata', title: 'Almond Spread', bg: '#F0D6C5', pattern: 'almond', href: '/buttery/mennulata', img: '/images/aj0vFVbRV8_Qf4MP_aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
    { id: 'pera_cannella', title: 'Pear and Cinnamon', bg: '#F1FBBF', pattern: 'pear', href: '/buttery/pera_cannella', img: '/images/aiHmlweQX7-eWwJR_pera_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp' },
]

const route = useRoute()
const cleanSlug = computed(() => {
    const raw = String(route.params.slug || 'caponata').replace(/\.html$/, '').toLowerCase()
    return raw in allProducts ? raw : 'caponata'
})

const product = computed(() => allProducts[cleanSlug.value] || allProducts.caponata)
const productJarSrcSet = computed(() => {
    const src = product.value.jarImage
    const base = src.replace(/\.webp$/, '')
    return `${base}-320.webp 320w, ${base}-480.webp 480w, ${src} 995w`
})
const productJarSizes = '(max-width: 480px) 260px, (max-width: 1024px) 280px, (max-width: 1583px) 380px, 24vw'

useHead(() => ({
    title: `${product.value.title} | BESTPICKLE FARM`,
    link: [
        {
            rel: 'preload',
            href: product.value.jarImage,
            imagesrcset: productJarSrcSet.value,
            imagesizes: productJarSizes,
            as: 'image',
            type: 'image/webp',
            fetchpriority: 'high',
        },
    ],
}))

// Filter out current product from "other products"
const filteredOtherProducts = computed(() =>
    otherProductsList
        .filter((p) => p.id !== cleanSlug.value)
        .map((p) => ({
            ...p,
            svgMarkup: getFruitMotifMarkup(p.pattern),
        }))
)

const isOtherDragging = ref(false)

const heroRootRef = ref<HTMLElement | null>(null)
const heroStageRef = ref<HTMLElement | null>(null)
const jarContainerRef = ref<HTMLElement | null>(null)

interface ProductJarInstance {
    setSpin: (progress: number) => void
    destroy: () => void
}

async function createProductJar(
    container: HTMLElement,
    options: { labelUrl: string; onReady?: () => void; isCurrent: () => boolean }
): Promise<ProductJarInstance | null> {
    const canvas = container.querySelector<HTMLCanvasElement>('[data-jar-canvas]')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !options.labelUrl) return null

    const THREE = await import('three')
    if (!options.isCurrent()) return null

    const {
        AmbientLight,
        ClampToEdgeWrapping,
        FrontSide,
        LatheGeometry,
        LinearFilter,
        LinearMipmapLinearFilter,
        Mesh,
        MeshStandardMaterial,
        OrthographicCamera,
        RepeatWrapping,
        Scene,
        SpotLight,
        SRGBColorSpace,
        TextureLoader,
        Vector2,
        WebGLRenderer,
    } = THREE

    const L = 630 / 1013
    const ae = 182 // FRONT_ROT
    const a = {
        CYL_TOP: 0.27,
        CYL_BOT: 0.87,
        CYL_WIDTH: 0.885,
        CYL_CURV: 3,
        GAP_LABEL: 0.09,
        LIGHT_INT: 0.58,
        LIGHT_AMB: 0.89,
        LIGHT_X: -1,
    }

    const initialOffset = ae / 360
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    renderer.outputColorSpace = SRGBColorSpace

    const scene = new Scene()
    const camera = new OrthographicCamera(-L / 2, L / 2, 0.5, -0.5, 0.01, 10)
    camera.position.z = 5

    const ambientLight = new AmbientLight(0xffffff, a.LIGHT_AMB)
    scene.add(ambientLight)

    const spotLight = new SpotLight(0xffffff, a.LIGHT_INT * 5)
    spotLight.distance = 6
    spotLight.angle = Math.PI / 4
    spotLight.penumbra = 0.7
    spotLight.decay = 1.2
    spotLight.position.set(a.LIGHT_X, 0.5, 0.6)
    scene.add(spotLight, spotLight.target)
    spotLight.target.position.x = 0
    spotLight.target.updateMatrixWorld()

    const Y = a.CYL_BOT - a.CYL_TOP
    const B = (a.CYL_WIDTH * L) / 2
    const points: Vector2[] = []
    const C = 16
    for (let e = 0; e <= C; e += 1) {
        points.push(new Vector2(B, (e / C - 0.5) * Y))
    }
    const geometry = new LatheGeometry(points, 128)

    const uOffset = { value: initialOffset }
    const uGap = { value: a.GAP_LABEL }

    const textureLoader = new TextureLoader()
    let isReadyFired = false
    let isTextureLoaded = false

    const texture = textureLoader.load(options.labelUrl, () => {
        isTextureLoaded = true
        needsDraw = true
    })
    texture.wrapS = RepeatWrapping
    texture.wrapT = ClampToEdgeWrapping
    texture.colorSpace = SRGBColorSpace
    texture.generateMipmaps = true
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()

    const material = new MeshStandardMaterial({
        map: texture,
        side: FrontSide,
        roughness: 0.72,
        metalness: 0,
    })

    material.onBeforeCompile = (shader) => {
        shader.uniforms.uGap = uGap
        shader.uniforms.uOffset = uOffset
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
uniform float uGap;
uniform float uOffset;`
        )
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
            #ifdef USE_MAP
              float _u = fract(vMapUv.x + uOffset);
              if (_u >= 1.0 - uGap) discard;
              float _r = _u / max(1.0 - uGap, 0.001);
              vec4 sampledDiffuseColor = texture2D(map, vec2(_r, vMapUv.y));
              diffuseColor *= sampledDiffuseColor;
            #endif
            `
        )
    }

    const mesh = new Mesh(geometry, material)
    mesh.position.y = 0.5 - (a.CYL_TOP + a.CYL_BOT) / 2
    mesh.rotation.x = (a.CYL_CURV * Math.PI) / 180
    scene.add(mesh)

    let domW = 0
    let domH = 0
    let needsDraw = true

    const updateSize = () => {
        const clientW = canvas.clientWidth || 540
        const clientH = canvas.clientHeight || 869
        if (!clientW || !clientH) return
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
        renderer.setPixelRatio(dpr)
        renderer.setSize(clientW, clientH, false)
        domW = renderer.domElement.width
        domH = renderer.domElement.height
        canvas.width = domW
        canvas.height = domH
        needsDraw = true
    }

    updateSize()
    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(canvas)

    let spin = 0
    let lastOffset = Number.NaN
    let isRunning = true
    let rafId = 0

    const renderLoop = () => {
        if (!isRunning) return
        if (!isTextureLoaded) {
            rafId = requestAnimationFrame(renderLoop)
            return
        }
        const currentOffsetVal = initialOffset - spin
        if (needsDraw || Math.abs(currentOffsetVal - lastOffset) > 0.0001) {
            uOffset.value = currentOffsetVal
            renderer.render(scene, camera)
            ctx.clearRect(0, 0, domW, domH)
            ctx.drawImage(renderer.domElement, 0, 0)
            lastOffset = currentOffsetVal
            needsDraw = false
            if (!isReadyFired) {
                isReadyFired = true
                options.onReady?.()
            }
        }
        rafId = requestAnimationFrame(renderLoop)
    }
    rafId = requestAnimationFrame(renderLoop)

    return {
        setSpin(progress: number) {
            spin = progress
        },
        destroy() {
            isRunning = false
            cancelAnimationFrame(rafId)
            resizeObserver.disconnect()
            geometry.dispose()
            material.dispose()
            texture.dispose()
            renderer.dispose()
            renderer.forceContextLoss?.()
        },
    }
}

let jarInstance: ProductJarInstance | null = null
let jarInitGeneration = 0
let lenis: Lenis | null = null
let removeLenisScrollListener: (() => void) | null = null
let currentScrollProgress = 0
let isHoverSpinning = false
let hoverSpinRaf = 0

function handleScroll(scrollY = window.scrollY) {
    if (!heroRootRef.value || !heroStageRef.value) return
    const triggerH = window.innerHeight * 0.4
    const progress = Math.max(0, Math.min(1, scrollY / triggerH))
    currentScrollProgress = progress
    heroStageRef.value.style.setProperty('--ph', String(progress))
    if (isHoverSpinning) {
        isHoverSpinning = false
        cancelAnimationFrame(hoverSpinRaf)
    }
    jarInstance?.setSpin(progress)
}

function handleWindowScroll() {
    handleScroll()
}

function onJarHover() {
    if (isHoverSpinning) return
    isHoverSpinning = true
    const startTime = performance.now()
    const DURATION = 2000
    const baseProgress = currentScrollProgress

    function spinTick(now: number) {
        const elapsed = now - startTime
        if (elapsed >= DURATION) {
            isHoverSpinning = false
            hoverSpinRaf = 0
            jarInstance?.setSpin(currentScrollProgress)
            return
        }
        const t = elapsed / DURATION
        const ease = t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2
        jarInstance?.setSpin(baseProgress + ease)
        hoverSpinRaf = requestAnimationFrame(spinTick)
    }
    hoverSpinRaf = requestAnimationFrame(spinTick)
}

function markHeroJarReady() {
    if (!jarContainerRef.value || !jarFlight.value || jarFlight.value.heroReady) return
    jarFlight.value = {
        ...jarFlight.value,
        to: measureJarRect(jarContainerRef.value),
        heroReady: true,
    }
}

async function initJar() {
    const generation = ++jarInitGeneration
    jarInstance?.destroy()
    jarInstance = null

    const container = jarContainerRef.value
    const labelUrl = product.value.labelImage
    if (container && labelUrl) {
        try {
            const instance = await createProductJar(container, {
                labelUrl,
                onReady: markHeroJarReady,
                isCurrent: () => generation === jarInitGeneration && container === jarContainerRef.value,
            })
            if (generation !== jarInitGeneration || container !== jarContainerRef.value) {
                instance?.destroy()
                return
            }
            jarInstance = instance
        } catch (error) {
            console.error('Failed to initialize product detail jar renderer', error)
        }
        handleScroll()
    }
    if (!jarInstance) {
        nextTick(markHeroJarReady)
    }
}

// ── Photo Gallery Slider with Momentum & Inertia Physics ───────────────────
const photoTrackRef = ref<HTMLElement | null>(null)
let photoDrag = {
    isDragging: false,
    startX: 0,
    startScroll: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    momentum: 0,
    current: 0,
    target: 0,
    raf: 0,
    step: 0,
    total: 0,
    half: 0,
    containerW: 0,
    slideW: 0,
}

function updatePhotoSliderPositions(pos: number) {
    const track = photoTrackRef.value
    if (!track) return
    const slides = Array.from(track.querySelectorAll<HTMLElement>('.photo-slider__slide'))
    const { step, total, half, containerW, slideW } = photoDrag
    if (!total || !slides.length) return
    const j = containerW / 2 - slideW / 2
    for (let c = 0; c < slides.length; c++) {
        let u = c * step - pos
        u = ((u % total) + total) % total
        if (u > half) u -= total
        slides[c].style.transform = `translate3d(${j + u}px, 0, 0)`

        // Parallax image shift inside slide
        const img = slides[c].querySelector<HTMLElement>('.photo-slider__img')
        if (img) {
            const bleed = (img.offsetWidth - slideW) / 2
            const span = (containerW + slideW) / 2 * 0.78
            const a = span ? Math.max(-1, Math.min(1, -u / span)) : 0
            const shift = (a === 0 ? 0 : Math.sign(a) * Math.pow(Math.abs(a), 0.84)) * bleed
            img.style.transform = `translate3d(calc(-50% + ${shift}px), 0, 0)`
        }
    }
}

function photoSliderRaf() {
    photoDrag.raf = 0
    if (!photoDrag.isDragging && Math.abs(photoDrag.momentum) > 0.05) {
        photoDrag.target += photoDrag.momentum
        photoDrag.momentum *= 0.93
        if (Math.abs(photoDrag.momentum) < 0.05) photoDrag.momentum = 0
    }
    photoDrag.current += (photoDrag.target - photoDrag.current) * 0.08
    if (Math.abs(photoDrag.target - photoDrag.current) < 0.4 && !photoDrag.momentum) {
        photoDrag.current = photoDrag.target
    }
    updatePhotoSliderPositions(photoDrag.current)
    if (photoDrag.isDragging || Math.abs(photoDrag.target - photoDrag.current) >= 0.4 || photoDrag.momentum) {
        photoDrag.raf = requestAnimationFrame(photoSliderRaf)
    }
}

function kickPhotoSlider() {
    if (!photoDrag.raf) {
        photoDrag.raf = requestAnimationFrame(photoSliderRaf)
    }
}

function initPhotoSlider() {
    const track = photoTrackRef.value
    if (!track) return
    const firstSlide = track.querySelector<HTMLElement>('.photo-slider__slide')
    if (!firstSlide) return
    photoDrag.containerW = track.clientWidth
    photoDrag.slideW = firstSlide.offsetWidth
    const gap = parseFloat(getComputedStyle(track).getPropertyValue('--photo-slide-gap')) || 40
    photoDrag.step = photoDrag.slideW + gap
    const slides = track.querySelectorAll<HTMLElement>('.photo-slider__slide')
    photoDrag.total = slides.length * photoDrag.step
    photoDrag.half = photoDrag.total / 2
    updatePhotoSliderPositions(photoDrag.current)
    // Show slides once positioned (CSS: opacity:0 → 1 via .is-ready)
    track.closest('.photo-slider')?.classList.add('is-ready')
}

function onPhotoPointerDown(e: PointerEvent) {
    const track = photoTrackRef.value
    if (!track || e.button !== 0) return
    photoDrag.isDragging = true
    photoDrag.startX = e.clientX
    photoDrag.startScroll = photoDrag.target
    photoDrag.lastX = e.clientX
    photoDrag.lastTime = performance.now()
    photoDrag.velocity = 0
    photoDrag.momentum = 0
    track.setPointerCapture(e.pointerId)
    track.closest('.photo-slider')?.classList.add('is-dragging')
}

function onPhotoPointerMove(e: PointerEvent) {
    if (!photoDrag.isDragging) return
    const dx = e.clientX - photoDrag.startX
    const now = performance.now()
    const dt = Math.max(1, now - photoDrag.lastTime)
    const instantVelocity = (e.clientX - photoDrag.lastX) / dt
    photoDrag.velocity = photoDrag.velocity * 0.76 + instantVelocity * 0.24
    photoDrag.lastX = e.clientX
    photoDrag.lastTime = now
    photoDrag.target = photoDrag.startScroll - dx
    kickPhotoSlider()
}

function onPhotoPointerUp(e: PointerEvent) {
    if (!photoDrag.isDragging) return
    photoDrag.isDragging = false
    photoTrackRef.value?.releasePointerCapture(e.pointerId)
    photoTrackRef.value?.closest('.photo-slider')?.classList.remove('is-dragging')
    photoDrag.momentum = -photoDrag.velocity * 16
    kickPhotoSlider()
}

function onPhotoKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') {
        e.preventDefault()
        photoDrag.momentum = 0
        photoDrag.target += photoDrag.step
        kickPhotoSlider()
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        photoDrag.momentum = 0
        photoDrag.target -= photoDrag.step
        kickPhotoSlider()
    }
}

// ── Other Products Slider Drag / Scroll ──────────────────────────────────────
const otherTrackRef = ref<HTMLElement | null>(null)
let otherDrag = {
    isDown: false,
    startX: 0,
    startScroll: 0,
    targetScroll: 0,
    currentScroll: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    momentum: 0,
    hasMoved: false,
    raf: 0,
}

function otherSliderFrame() {
    otherDrag.raf = 0
    const el = otherTrackRef.value
    if (!el) return

    if (!otherDrag.isDown && Math.abs(otherDrag.momentum) > 0.05) {
        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
        const nextTarget = Math.min(maxScroll, Math.max(0, otherDrag.targetScroll + otherDrag.momentum))
        if (nextTarget === otherDrag.targetScroll) otherDrag.momentum = 0
        otherDrag.targetScroll = nextTarget
        otherDrag.momentum *= 0.93
        if (Math.abs(otherDrag.momentum) < 0.05) otherDrag.momentum = 0
    }

    const distance = otherDrag.targetScroll - otherDrag.currentScroll
    if (Math.abs(distance) < 0.4) {
        otherDrag.currentScroll = otherDrag.targetScroll
    } else {
        otherDrag.currentScroll += distance * 0.18
    }
    el.scrollLeft = otherDrag.currentScroll

    if (Math.abs(otherDrag.targetScroll - otherDrag.currentScroll) >= 0.4 || otherDrag.momentum) {
        otherDrag.raf = requestAnimationFrame(otherSliderFrame)
    }
}

function kickOtherSlider() {
    if (!otherDrag.raf) otherDrag.raf = requestAnimationFrame(otherSliderFrame)
}

function onOtherPointerDown(e: PointerEvent) {
    const el = otherTrackRef.value
    if (!el || e.button !== 0 || e.pointerType === 'touch') return
    otherDrag.isDown = true
    otherDrag.startX = e.clientX
    otherDrag.startScroll = el.scrollLeft
    otherDrag.targetScroll = el.scrollLeft
    otherDrag.currentScroll = el.scrollLeft
    otherDrag.lastX = e.clientX
    otherDrag.lastTime = performance.now()
    otherDrag.velocity = 0
    otherDrag.momentum = 0
    otherDrag.hasMoved = false
    hideCursorLabel()
    window.addEventListener('pointermove', onOtherPointerMove, { passive: true })
    window.addEventListener('pointerup', onOtherPointerUp)
    window.addEventListener('pointercancel', onOtherPointerUp)
}

function onOtherPointerMove(e: PointerEvent) {
    const el = otherTrackRef.value
    if (!otherDrag.isDown || !el) return
    const dx = e.clientX - otherDrag.startX
    if (Math.abs(dx) > 4 && !otherDrag.hasMoved) {
        otherDrag.hasMoved = true
        isOtherDragging.value = true
        el.classList.add('is-dragging')
    }
    const now = performance.now()
    const dt = Math.max(1, now - otherDrag.lastTime)
    const instantVelocity = (e.clientX - otherDrag.lastX) / dt
    otherDrag.velocity = otherDrag.velocity * 0.76 + instantVelocity * 0.24
    otherDrag.lastX = e.clientX
    otherDrag.lastTime = now
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    otherDrag.targetScroll = Math.min(maxScroll, Math.max(0, otherDrag.startScroll - dx))

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        otherDrag.currentScroll = otherDrag.targetScroll
        el.scrollLeft = otherDrag.targetScroll
    } else {
        kickOtherSlider()
    }
}

function onOtherPointerUp(e: PointerEvent) {
    const el = otherTrackRef.value
    if (!otherDrag.isDown || !el) return
    otherDrag.isDown = false
    otherDrag.momentum = e.type === 'pointerup'
        && otherDrag.hasMoved
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? -otherDrag.velocity * 16
        : 0
    isOtherDragging.value = false
    el.classList.remove('is-dragging')
    window.removeEventListener('pointermove', onOtherPointerMove)
    window.removeEventListener('pointerup', onOtherPointerUp)
    window.removeEventListener('pointercancel', onOtherPointerUp)
    kickOtherSlider()
}

function onOtherClick(e: MouseEvent) {
    if (otherDrag.hasMoved) {
        e.preventDefault()
        e.stopPropagation()
    }
}

onMounted(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lenis = new Lenis({ autoRaf: true })
        removeLenisScrollListener = lenis.on('scroll', ({ animatedScroll }) => {
            handleScroll(animatedScroll)
        })
    } else {
        window.addEventListener('scroll', handleWindowScroll, { passive: true })
    }
    initJar()
    window.addEventListener('resize', handleWindowScroll)
    setTimeout(() => {
        initPhotoSlider()
    }, 100)
    window.addEventListener('resize', initPhotoSlider)
})

watch(cleanSlug, () => {
    setTimeout(() => {
        initJar()
        initPhotoSlider()
    }, 50)
})

onBeforeUnmount(() => {
    jarInitGeneration += 1
    removeLenisScrollListener?.()
    removeLenisScrollListener = null
    lenis?.destroy()
    lenis = null
    window.removeEventListener('scroll', handleWindowScroll)
    window.removeEventListener('resize', handleWindowScroll)
    window.removeEventListener('resize', initPhotoSlider)
    window.removeEventListener('pointermove', onOtherPointerMove)
    window.removeEventListener('pointerup', onOtherPointerUp)
    window.removeEventListener('pointercancel', onOtherPointerUp)
    cancelAnimationFrame(hoverSpinRaf)
    cancelAnimationFrame(photoDrag.raf)
    cancelAnimationFrame(otherDrag.raf)
    otherTrackRef.value?.classList.remove('is-dragging')
    jarInstance?.destroy()
    jarInstance = null
})
</script>

<template>
    <div class="product-detail">
        <section ref="heroRootRef" class="product-hero">
            <div ref="heroStageRef" class="product-hero__stage">
                <h1
                    aria-label="Sicilian Caponata"
                    class="product-hero__title"
                    v-html="product.titleHtml"
                />

                <div class="product-hero__meta container">
                    <div class="grid-12">
                        <a
                            :href="product.categoryHref"
                            class="product-hero__meta-item product-hero__meta-item--left product-hero__meta-item--link"
                        >
                            {{ product.category }}
                        </a>
                        <p class="product-hero__meta-item product-hero__meta-item--right">
                            Made in<br>Sicily – Italy
                        </p>
                    </div>
                </div>

                <div
                    ref="jarContainerRef"
                    :class="['product-hero__jar', { 'is-flight-pending': isJarFlying }]"
                    @pointerenter="onJarHover"
                >
                    <img
                        class="product-hero__jar-base"
                        :src="product.jarImage"
                        :srcset="productJarSrcSet"
                        :sizes="productJarSizes"
                        :alt="product.title"
                        width="995"
                        height="1600"
                        loading="eager"
                        fetchpriority="high"
                    />
                    <canvas
                        class="product-hero__jar-label"
                        data-jar-canvas
                        aria-hidden="true"
                    />
                </div>
            </div>
        </section>

        <section class="page-intro product-detail__intro">
            <div class="container">
                <div class="grid-12">
                    <div class="page-intro__inner">
                        <span class="page-intro__rhombus" aria-hidden="true"></span>
                        <div class="page-intro__text rich-text" data-animate="fade-up">
                            <p>{{ product.quote }}</p>
                            <p v-html="product.ingredients"></p>
                        </div>
                        <div class="page-intro__after rich-text" data-animate="fade-up" data-animate-delay="100">
                            <p>{{ product.allergens }}</p>
                        </div>
                        <span class="page-intro__rhombus" aria-hidden="true"></span>
                    </div>
                </div>
            </div>
        </section>

        <section class="product-meta">
            <div class="container">
                <div class="grid-12">
                    <div class="product-meta__inner">
                        <div class="product-meta__col" data-animate="fade-up">
                            <p class="product-meta__label">Useful tips</p>
                            <p class="product-meta__value">{{ product.tips }}</p>
                        </div>
                        <div class="product-meta__col meta-border-left" data-animate="fade-up" data-animate-delay="100">
                            <p class="product-meta__label">Available weights</p>
                            <ul class="product-meta__weights">
                                <li
                                    v-for="w in product.weights"
                                    :key="w"
                                    class="product-meta__weight"
                                >
                                    {{ w }}
                                </li>
                            </ul>
                        </div>
                        <div class="product-meta__col" data-animate="fade-up" data-animate-delay="200">
                            <p class="product-meta__label">Shelf life</p>
                            <p class="product-meta__value">{{ product.shelfLife }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section class="photo-slider" data-header-light data-animate="fade-in">
            <p class="visually-hidden">Use the left and right arrow keys to browse the photos.</p>
            <div
                ref="photoTrackRef"
                class="photo-slider__track"
                tabindex="0"
                role="group"
                aria-roledescription="carousel"
                aria-label="Photo gallery"
                @pointerdown="onPhotoPointerDown"
                @pointermove="onPhotoPointerMove"
                @pointerup="onPhotoPointerUp"
                @pointercancel="onPhotoPointerUp"
                @keydown="onPhotoKeydown"
                @pointerenter="showCursorLabel('Drag')"
                @pointerleave="hideCursorLabel()"
            >
                <figure
                    v-for="(img, idx) in product.gallery"
                    :key="`${img}-${idx}`"
                    class="photo-slider__slide"
                >
                    <img
                        :src="img"
                        :alt="`${product.title} photo ${idx + 1}`"
                        class="photo-slider__img"
                        draggable="false"
                        loading="lazy"
                    />
                </figure>
            </div>
        </section>

        <section class="other-products" data-animate="fade-in">
            <div class="container">
                <div class="grid-12">
                    <h2 class="other-products__title">The other products</h2>
                </div>
            </div>
            <div class="product-slider">
                <div
                    ref="otherTrackRef"
                    class="product-slider__track is-scroll"
                    @pointerdown="onOtherPointerDown"
                >
                    <ProductSlide
                        v-for="op in filteredOtherProducts"
                        :key="op.id"
                        :item="op"
                        :dragging="isOtherDragging"
                        @click="onOtherClick"
                    />
                </div>
            </div>
        </section>
    </div>
</template>
