<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { getFruitMotifMarkup, type FruitMotifKey } from '~/utils/fruitMotifs'

useHead({
    title: 'Sicilian jams, pestos and preserves | BESTPICKLE FARM',
    meta: [
        {
            name: 'description',
            content: 'Discover BESTPICKLE FARM’s Sicilian jams, spreads, pestos and artisanal preserves.',
        },
    ],
    link: [
        {
            rel: 'preload',
            href: '/images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ-960.webp',
            imagesrcset: '/images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ-960.webp 960w, /images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ.webp 2000w',
            imagesizes: '100vw',
            as: 'image',
            type: 'image/webp',
            fetchpriority: 'high',
        },
    ],
})

interface ButteryProduct {
    id: string
    title: string
    bg: string
    pattern: FruitMotifKey
    href: string
    img: string
}

function createSlides(products: ButteryProduct[]) {
    return products.map(({ pattern, ...product }) => ({
        ...product,
        svgMarkup: getFruitMotifMarkup(pattern),
    }))
}

const jams = createSlides([
    {
        id: 'marmellata_arancia',
        title: 'Orange Marmalade',
        bg: '#FFE7C8',
        pattern: 'orange',
        href: '/buttery/marmellata_arancia',
        img: '/images/aiHjEweQX7-eWwIw_Frame42_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'fregole_bacche',
        title: 'Strawberry and Goji Berry',
        bg: '#FFC6B8',
        pattern: 'strawberry',
        href: '/buttery/fregole_bacche',
        img: '/images/aiHltAeQX7-eWwJL_fragole_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'gelsi_neri',
        title: 'Extra Black Mulberry Jam',
        bg: '#D7DEF2',
        pattern: 'mulberry',
        href: '/buttery/gelsi_neri',
        img: '/images/aiHkXgeQX7-eWwI5_gelsineri_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'pera_cannella',
        title: 'Pear and Cinnamon',
        bg: '#F1FBBF',
        pattern: 'pear',
        href: '/buttery/pera_cannella',
        img: '/images/aiHmlweQX7-eWwJR_pera_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
])

const creams = createSlides([
    {
        id: 'smeralda',
        title: 'Pistachio Cream',
        bg: '#E6FFC7',
        pattern: 'pistachio',
        href: '/buttery/smeralda',
        img: '/images/aj0umFbRV8_Qf4LH_aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'mennulata',
        title: 'Almond Spread',
        bg: '#F0D6C5',
        pattern: 'almond',
        href: '/buttery/mennulata',
        img: '/images/aj0vFVbRV8_Qf4MP_aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
])

const savoury = createSlides([
    {
        id: 'smeraldo',
        title: 'Pistachio Pesto',
        bg: '#E6FFC7',
        pattern: 'pistachio',
        href: '/buttery/smeraldo',
        img: '/images/aiRE7geQX7-eW8Ku_smaraldo_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'caponata',
        title: 'Sicilian Caponata',
        bg: '#D7DEF2',
        pattern: 'eggplant',
        href: '/buttery/caponata',
        img: '/images/aiRGHgeQX7-eW8K0_sinfonia_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'pestorosso',
        title: 'Iblean Red Pesto',
        bg: '#F8C8D0',
        pattern: 'tomato',
        href: '/buttery/pestorosso',
        img: '/images/aiRHEgeQX7-eW8K6_prestorosso_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
    {
        id: 'cipolla',
        title: 'Sweet and Sour Onions',
        bg: '#FFE9D7',
        pattern: 'onion',
        href: '/buttery/cipolla',
        img: '/images/aiRFeQeQX7-eW8Kx_cipollsa_result.auto_format_2Ccompress_rect_1_2C0_2C734_2C962_w_828.webp',
    },
])

const monoPackProducts = [
    { product: 'Sunburst Gold', shelfLife: '36 months', weight: '30g' },
    { product: 'Dawn Clementine', shelfLife: '36 months', weight: '30g' },
    { product: 'Ruby Berry', shelfLife: '36 months', weight: '30g' },
    { product: 'Crimson Orchard', shelfLife: '36 months', weight: '30g' },
    { product: 'Amber Glow', shelfLife: '36 months', weight: '30g' },
    { product: 'Velvet Fig', shelfLife: '18 months', weight: '30g' },
    { product: 'White Mandorla', shelfLife: '18 months', weight: '30g' },
    { product: 'Nocciola Oro', shelfLife: '18 months', weight: '30g' },
]

type ButteryCategory = 'marmellate' | 'creme' | 'salati' | 'monopack'

const categories: Array<{ id: ButteryCategory; label: string }> = [
    { id: 'marmellate', label: 'Sweet' },
    { id: 'creme', label: 'Spreads' },
    { id: 'salati', label: 'Ambrosia' },
    { id: 'monopack', label: 'Mini Jars' },
]

const mainRef = ref<HTMLElement | null>(null)
const heroRef = ref<HTMLElement | null>(null)
const heroStageRef = ref<HTMLElement | null>(null)
const heroTitleRef = ref<HTMLElement | null>(null)
const heroCoverRef = ref<HTMLElement | null>(null)
const heroCoverTitleRef = ref<HTMLElement | null>(null)
const activeCategory = ref<ButteryCategory>('marmellate')
const isProductNavVisible = ref(false)
const isCategoryMenuOpen = ref(false)
const activeCategoryLabel = computed(
    () => categories.find((category) => category.id === activeCategory.value)?.label ?? '',
)
let lenis: Lenis | null = null

function updateHeroAnimation() {
    const hero = heroRef.value
    const stage = heroStageRef.value
    const cover = heroCoverRef.value
    const title = heroTitleRef.value
    const coverTitle = heroCoverTitleRef.value
    if (!hero || !stage || !cover || !title || !coverTitle) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cover.style.removeProperty('top')
        cover.style.removeProperty('left')
        cover.style.removeProperty('border-radius')
        cover.style.removeProperty('width')
        cover.style.removeProperty('height')
        title.style.removeProperty('opacity')
        coverTitle.style.removeProperty('opacity')
        coverTitle.style.removeProperty('transform')
        return
    }

    const scrollDistance = stage.clientHeight * 1.2
    const progress = Math.min(Math.max(-hero.getBoundingClientRect().top / scrollDistance, 0), 1)
    const coverProgress = Math.min(progress / 0.72, 1)
    const sideGap = window.innerWidth <= 767
        ? 20
        : Math.max(30, Math.min(40, window.innerWidth * 0.02))
    const isMobile = window.innerWidth <= 767
    const isTablet = window.innerWidth > 767 && window.innerWidth <= 1024
    const headingBottom = title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top
    const headingGap = isMobile ? 24 : isTablet ? 32 : 48
    const startTop = headingBottom + headingGap
    const maxBorderRadius = 15
    const width = stage.clientWidth - sideGap * 2
    const aspectRatio = isMobile
        ? 0.86
        : isTablet
            ? 2.76
            : 1920 / 1404
    const startHeight = Math.max(width / aspectRatio, stage.clientHeight - startTop)

    cover.style.top = `${startTop * (1 - coverProgress)}px`
    cover.style.borderRadius = `${maxBorderRadius * (1 - coverProgress)}px`
    cover.style.left = `${sideGap * (1 - coverProgress)}px`
    cover.style.width = `${width + sideGap * 2 * coverProgress}px`
    cover.style.height = `${startHeight + (stage.clientHeight - startHeight) * coverProgress}px`
    title.style.opacity = `${1 - coverProgress}`

    const textProgress = Math.min(Math.max((progress - 0.72) / 0.28, 0), 1)
    coverTitle.style.opacity = `${textProgress}`
    coverTitle.style.transform = `translate(-50%, calc(-50% + ${(1 - textProgress) * 24}px))`
}

function updateButteryImageParallax() {
    const main = mainRef.value
    if (!main) return

    const images = main.querySelectorAll<HTMLElement>(
        '.buttery-hero__image, .buttery-section__cover img, .buttery-savoury__background, .buttery-savoury__foreground, .buttery-mono__cover img, .buttery-outro img',
    )
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    for (const image of images) {
        if (reduceMotion) {
            image.style.removeProperty('transform')
            continue
        }

        const container = image.closest<HTMLElement>(
            '.buttery-hero__cover, .buttery-section__cover, .buttery-savoury__visual, .buttery-mono__cover, .buttery-outro',
        )
        if (!container) continue

        const bounds = container.getBoundingClientRect()
        const progress = Math.min(
            Math.max((window.innerHeight - bounds.top) / (window.innerHeight + bounds.height), 0),
            1,
        )
        const offset = (progress - 0.5) * bounds.height * 0.256

        if (image.matches('.buttery-outro img')) {
            const scale = 1.18 - progress * 0.18
            image.style.transform = `translate3d(0, ${offset * 0.5}px, 0) scale(${scale})`
            continue
        }

        const speed = image.matches('.buttery-savoury__background')
            ? -0.35
            : image.matches('.buttery-savoury__foreground, .buttery-hero__image')
                ? 0.3
                : 1
        image.style.transform = `translate3d(0, ${offset * speed}px, 0)`
    }
}

function updateProductNavigation() {
    if (!mainRef.value) return

    updateHeroAnimation()
    updateButteryImageParallax()
    const threshold = window.innerHeight * 0.45
    let active: ButteryCategory = categories[0].id

    for (const category of categories) {
        const section = document.getElementById(category.id)
        if (section && section.getBoundingClientRect().top <= threshold) {
            active = category.id
        }
    }

    activeCategory.value = active
    const mainBottom = mainRef.value.getBoundingClientRect().bottom + window.scrollY
    isProductNavVisible.value = window.scrollY > 1200
        && window.scrollY + window.innerHeight < mainBottom + window.innerHeight * 0.4
}

function scrollToCategory(id: ButteryCategory) {
    const section = document.getElementById(id)
    if (!section) return

    activeCategory.value = id
    isCategoryMenuOpen.value = false

    if (lenis) {
        lenis.scrollTo(section)
    } else {
        section.scrollIntoView({ behavior: 'auto', block: 'start' })
    }
}

onMounted(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lenis = new Lenis({ autoRaf: true })
    }
    window.addEventListener('scroll', updateProductNavigation, { passive: true })
    window.addEventListener('resize', updateProductNavigation)
    updateProductNavigation()
})

onBeforeUnmount(() => {
    lenis?.destroy()
    lenis = null
    window.removeEventListener('scroll', updateProductNavigation)
    window.removeEventListener('resize', updateProductNavigation)
})
</script>

<template>
    <main ref="mainRef" class="buttery-page">
        <section ref="heroRef" class="buttery-hero" aria-labelledby="buttery-title">
            <div ref="heroStageRef" class="buttery-hero__stage">
                <div class="buttery-hero__head container">
                    <h1 id="buttery-title" ref="heroTitleRef" class="buttery-hero__title">Buttery</h1>
                </div>
                <div ref="heroCoverRef" class="buttery-hero__cover">
                    <div class="buttery-hero__cover-media">
                        <picture>
                            <source
                                type="image/webp"
                                srcset="/images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ-960.webp 960w, /images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ.webp 2000w"
                                sizes="100vw"
                            />
                            <img
                                class="buttery-hero__image"
                                src="/images/magnific_farmlifestyledigitalart232151551052_mEAHgoqhJQ.jpg"
                                alt="A Sicilian lunch featuring produce from BESTPICKLE FARM"
                                fetchpriority="high"
                                decoding="async"
                            />
                        </picture>
                    </div>
                    <h2 ref="heroCoverTitleRef" class="buttery-hero__cover-title">Every Jar, a Taste of the Sicilian Harvest.</h2>
                </div>
            </div>
        </section>

        <section class="buttery-intro" aria-label="About our buttery">
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
            <p data-animate="fade-up">
                From peak-season harvests come our small-batch delicacies. Discover the BESTPICKLE Farm buttery: a curated collection of pestos, caponata, and preserves made with pure, simple ingredients.
            </p>
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
        </section>

        <section id="marmellate" class="buttery-section" aria-labelledby="jams-title">
            <div class="container">
                <h2 id="jams-title" class="buttery-section__title" data-animate="fade-up">Sweet</h2>
                <div class="buttery-section__body buttery-section__body--image">
                    <figure class="buttery-section__cover" data-animate="scale-up">
                        <img
                            src="/images/air0fqlQnVZVEOYX_picnic5_result.auto_format_2Ccompress_w_2400.webp"
                            alt="Picnic with Sicilian produce – Jams and marmalades"
                            loading="lazy"
                            decoding="async"
                        />
                    </figure>
                    <div class="buttery-section__aside" data-animate="fade-up">
                        <p>
                            Crafted in small batches under the Sicilian sun, our marmalades and jams simmer slowly with fruit pulp, peel, and sugar to capture peak-season color and aroma—elevated by a delicate modern twist. Spoon them over warm bread at breakfast, or serve alongside aged cheeses and tender white meats.
                        </p>
                        <div class="buttery-weights">
                            <p>Available weights</p>
                            <ul>
                                <li>240g</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
            <div class="product-slider">
                <div class="product-slider__track is-scroll">
                    <ProductSlide v-for="item in jams" :key="item.id" :item="item" />
                </div>
            </div>
        </section>

        <section id="creme" class="buttery-section buttery-section--creams" aria-labelledby="creams-title">
            <div class="container">
                <h2 id="creams-title" class="buttery-section__title" data-animate="fade-up">Gourmet Spreads</h2>
                <div class="buttery-section__body buttery-section__body--aside-first">
                    <div class="product-slider is-inline">
                        <div class="product-slider__track">
                            <ProductSlide v-for="item in creams" :key="item.id" :item="item" />
                        </div>
                    </div>
                    <div class="buttery-section__aside" data-animate="fade-up">
                        <p>
                            Slow-crafted indulgence from Sicily. Our artisanal spreads gently refine select pistachios and almonds into velvety, rich creams—bringing pure nut flavor and silky texture to every spoonful.
                        </p>
                        <div class="buttery-weights">
                            <p>Available weights</p>
                            <ul>
                                <li>190g</li>
                                <li>1kg</li>
                                <li>3kg</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section id="salati" class="buttery-section buttery-section--savoury" aria-labelledby="savoury-title">
            <div class="buttery-savoury__visual" data-animate="fade-in">
                <img
                    class="buttery-savoury__background"
                    src="/images/aiPUVweQX7-eW77T_fondo_salati_result.auto_format_2Ccompress_w_2400.webp"
                    alt=""
                    loading="lazy"
                    decoding="async"
                />
                <img
                    class="buttery-savoury__foreground"
                    src="/images/ajUFio1P9HI4Ut67_Frame76_result.auto_format_2Ccompress_w_2400.webp"
                    alt="Savoury Sicilian preserves with fresh local produce"
                    loading="lazy"
                    decoding="async"
                />
                <h2 id="savoury-title" class="buttery-savoury__title">Ambrosia</h2>
            </div>
            <div class="buttery-savoury__details" data-animate="fade-up">
                <p>
                    Where bright Sicilian citrus meets the richness of the garden—from vibrant marmalades crafted with sun-ripened fruit to savory pestos and pâtés made from select vegetables, sun-dried tomatoes, and plump olives. Every jar is prepared to honor the true character of its ingredients, bringing the warmth and aroma of the countryside straight to your table. Ideal for tossing with pasta, serving at aperitivo, or spooning over gourmet bruschetta.
                </p>
                <div class="buttery-weights">
                    <p>Available weights</p>
                    <ul>
                        <li>190g</li>
                        <li>1.5kg</li>
                        <li>2.5kg</li>
                    </ul>
                </div>
            </div>
            <div class="product-slider">
                <div class="product-slider__track is-scroll">
                    <ProductSlide v-for="item in savoury" :key="item.id" :item="item" />
                </div>
            </div>
        </section>

        <section id="monopack" class="buttery-section buttery-section--mono" aria-labelledby="mono-title">
            <div class="container">
                <div class="buttery-mono__inner">
                    <h2 id="mono-title" class="buttery-section__title" data-animate="fade-up">MINI JARS</h2>
                    <p class="buttery-mono__text" data-animate="fade-up" data-animate-delay="100">
                        Breakfast is often the most memorable moment of a guest’s stay. That is why we have sealed the freshness of our Sicilian harvests into an elegant single-serve format. Created by BESTPICKLE Farm for refined hospitality, this line pairs the artisanal quality of our jams, marmalades, and spreads with the convenience of effortless table service—bringing pure sunshine, freshness, and unforgettable flavor to every morning.
                    </p>
                    <figure class="buttery-mono__cover" data-animate="fade-in">
                        <img
                            src="/images/aiSJmgeQX7-eW8Qx_monodose.auto_format_2Ccompress_w_2400.webp"
                            alt="Single-serve flavours for breakfasts in hotels and B&Bs"
                            loading="lazy"
                            decoding="async"
                        />
                    </figure>
                    <div class="buttery-mono__table" role="table" aria-label="Mono Pack product details" data-animate="fade-up">
                        <div class="buttery-mono__row buttery-mono__row--head" role="row">
                            <span role="columnheader">Product</span>
                            <span role="columnheader">Shelf life</span>
                            <span role="columnheader">Weight</span>
                        </div>
                        <div
                            v-for="item in monoPackProducts"
                            :key="item.product"
                            class="buttery-mono__row"
                            role="row"
                        >
                            <span role="cell">{{ item.product }}</span>
                            <span role="cell">{{ item.shelfLife }}</span>
                            <span role="cell">{{ item.weight }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section class="buttery-outro" aria-label="BESTPICKLE FARM preserves" data-animate="fade-in">
            <img
                src="/images/aiUYyAeQX7-eW8UX_immaginefinale_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1080_w_2400.webp"
                alt="Sicilian jams, pâtés and sauces, all locally sourced"
                loading="lazy"
                decoding="async"
            />
        </section>

        <nav
            class="buttery-category-nav"
            :class="{ 'is-visible': isProductNavVisible, 'is-open': isCategoryMenuOpen }"
            aria-label="Product lines"
            :aria-hidden="!isProductNavVisible"
            :inert="!isProductNavVisible"
        >
            <ul>
                <li v-for="category in categories" :key="category.id">
                    <button
                        type="button"
                        :class="{ 'is-active': activeCategory === category.id }"
                        :aria-current="activeCategory === category.id ? 'location' : undefined"
                        @click="scrollToCategory(category.id)"
                    >
                        {{ category.label }}
                    </button>
                </li>
            </ul>
            <div class="buttery-category-nav__mobile-control">
                <span class="buttery-category-nav__current">
                    {{ activeCategoryLabel }}
                </span>
                <button
                    type="button"
                    class="buttery-category-nav__toggle"
                    aria-label="Toggle product categories"
                    :aria-expanded="isCategoryMenuOpen"
                    @click="isCategoryMenuOpen = !isCategoryMenuOpen"
                >
                    <span :class="{ 'is-open': isCategoryMenuOpen }" aria-hidden="true"></span>
                </button>
            </div>
        </nav>
    </main>
</template>
