<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useCursorLabel } from '~/composables/useCursorLabel'
import { getFruitMotifMarkup, type FruitMotifKey } from '~/utils/fruitMotifs'

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const creationHeroImage = '/images/aiwEEalQnVZVESdk_limoni_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1440_w_2400.webp'
const creationHeroSrcSet = `${creationHeroImage.replace(/\.webp$/, '-960.webp')} 960w, ${creationHeroImage} 2000w`
const creationPhotoSizes = '(max-width: 480px) 111vw, (max-width: 1024px) 98vw, 81vw'

function getCreationPhotoSrcSet(src: string) {
    return `${src.replace(/\.webp$/, '-960.webp')} 960w, ${src} 2000w`
}

useHead({
    title: 'Creation | BESTPICKLE FARM',
    link: [
        {
            rel: 'preload',
            href: creationHeroImage.replace(/\.webp$/, '-960.webp'),
            imagesrcset: creationHeroSrcSet,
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

const monoPackProducts = [
    { product: 'Navel Oranges — Eating Grade', availability: 'November 22 — January 15'},
    { product: 'Navel Oranges — Pressing Grade', availability: 'November 15 — January 15'},
    { product: 'Moro Blood Oranges — Eating Grade', availability: 'January 01 — February 28'},
    { product: 'Moro Blood Oranges — Pressing Grade', availability: 'January 15 — February 15'},
    { product: 'Femminello Siracusa Lemons — Fresh Market', availability: 'November 10 — April 15'},
]

const vacuumProducts = [
    { product: 'Tuono Shelled Almonds', weight: '500g', pcsXctn: '12'},
    { product: 'Volcanic Shelled Pistachios', weight: '500g', pcsXctn: '12'},
    { product: 'Tuono Shelled Almonds', weight: '1kg', pcsXctn: '8'},
    { product: 'Volcanic Shelled Pistachios', weight: '1kg', pcsXctn: '8'},
]

const creationGallery = [
    {
        src: '/images/GJcS5EfIPn_hXgmJ_piantaagrumi_result.auto_format_2Ccompress_w_2400.webp',
        alt: 'Blossoms growing on a citrus tree',
    },
    {
        src: '/images/aivBdalQnVZVERGJ_arance_result.auto_format_2Ccompress_w_2400.webp',
        alt: 'Fresh Sicilian oranges on the tree',
    },
    {
        src: '/images/28101.webp',
        alt: 'Harvested citrus fruits ready for sorting',
    },
]

const creationGallerySecond = [
    {
        src: '/images/2148568604.webp',
        alt: 'Blossoms growing on a citrus tree',
    },
    {
        src: '/images/2739.webp',
        alt: 'Fresh Sicilian oranges on the tree',
    },
    {
        src: '/images/3041.webp',
        alt: 'Harvested citrus fruits ready for sorting',
    },
]
type CreationCategory = 'citrusfruits' | 'driedfruits'

const categories: Array<{ id: CreationCategory; label: string }> = [
    { id: 'citrusfruits', label: 'Citrus Groves' },
    { id: 'driedfruits', label: 'Dry Fruits' },
]

const mainRef = ref<HTMLElement | null>(null)
const heroRef = ref<HTMLElement | null>(null)
const heroStageRef = ref<HTMLElement | null>(null)
const heroTitleRef = ref<HTMLElement | null>(null)
const heroCoverRef = ref<HTMLElement | null>(null)
const heroCoverTitleRef = ref<HTMLElement | null>(null)
const activeCategory = ref<CreationCategory>('citrusfruits')
const isProductNavVisible = ref(false)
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
    const isMobile = window.innerWidth <= 767
    const isTablet = window.innerWidth > 767 && window.innerWidth <= 1024
    const sideGap = isMobile
        ? 20
        : Math.max(30, Math.min(40, window.innerWidth * 0.02))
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
        '.buttery-section__cover img, .buttery-savoury__background, .buttery-savoury__foreground, .buttery-mono__cover img, .buttery-outro img',
    )
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    for (const image of images) {
        if (reduceMotion) {
            image.style.removeProperty('transform')
            continue
        }

        const container = image.closest<HTMLElement>(
            '.buttery-section__cover, .buttery-savoury__visual, .buttery-mono__cover, .buttery-outro',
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
            : image.matches('.buttery-savoury__foreground')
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
    let active: CreationCategory = categories[0].id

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

function scrollToCategory(id: CreationCategory) {
    const section = document.getElementById(id)
    if (!section) return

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
    window.addEventListener('resize', initPhotoSlider)
    photoSliderInitTimer = setTimeout(initPhotoSlider, 100)
    updateProductNavigation()
})

onBeforeUnmount(() => {
    if (photoSliderInitTimer) clearTimeout(photoSliderInitTimer)
    cancelAnimationFrame(photoDrag.raf)
    lenis?.destroy()
    lenis = null
    window.removeEventListener('scroll', updateProductNavigation)
    window.removeEventListener('resize', updateProductNavigation)
    window.removeEventListener('resize', initPhotoSlider)
})

// ── Photo Gallery Slider with Momentum & Inertia Physics ───────────────────
const photoTrackRef = ref<HTMLElement | null>(null)
const photoTrackSecondRef = ref<HTMLElement | null>(null)
let photoSliderInitTimer: ReturnType<typeof setTimeout> | undefined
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

function getPhotoTracks() {
    return [photoTrackRef.value, photoTrackSecondRef.value].filter(
        (track): track is HTMLElement => track !== null,
    )
}

function updatePhotoSliderPositions(pos: number, track: HTMLElement) {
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
    for (const track of getPhotoTracks()) {
        updatePhotoSliderPositions(photoDrag.current, track)
    }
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
    const tracks = getPhotoTracks()
    const firstTrack = tracks[0]
    if (!firstTrack) return
    const firstSlide = firstTrack.querySelector<HTMLElement>('.photo-slider__slide')
    if (!firstSlide) return
    photoDrag.containerW = firstTrack.clientWidth
    photoDrag.slideW = firstSlide.offsetWidth
    const gap = parseFloat(getComputedStyle(firstTrack).getPropertyValue('--photo-slide-gap')) || 40
    photoDrag.step = photoDrag.slideW + gap
    const slides = firstTrack.querySelectorAll<HTMLElement>('.photo-slider__slide')
    photoDrag.total = slides.length * photoDrag.step
    photoDrag.half = photoDrag.total / 2
    for (const track of tracks) {
        updatePhotoSliderPositions(photoDrag.current, track)
        track.closest('.photo-slider')?.classList.add('is-ready')
    }
}

function onPhotoPointerDown(e: PointerEvent) {
    const track = e.currentTarget
    if (!(track instanceof HTMLElement) || e.button !== 0) return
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
    const track = e.currentTarget
    if (track instanceof HTMLElement) {
        if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId)
        track.closest('.photo-slider')?.classList.remove('is-dragging')
    }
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

</script>

<template>
    <main ref="mainRef" class="creation-page">
        <section ref="heroRef" class="buttery-hero" aria-labelledby="buttery-title">
            <div ref="heroStageRef" class="buttery-hero__stage">
                <div class="buttery-hero__head container">
                    <h1 id="buttery-title" ref="heroTitleRef" class="buttery-hero__title">Creation</h1>
                </div>
                <div ref="heroCoverRef" class="buttery-hero__cover">
                    <div class="buttery-hero__cover-media">
                        <img
                            class="buttery-hero__image"
                            :src="creationHeroImage"
                            :srcset="creationHeroSrcSet"
                            sizes="100vw"
                            alt="A Sicilian lunch featuring produce from BESTPICKLE FARM"
                            fetchpriority="high"
                            decoding="async"
                        />
                    </div>
                    <h2 ref="heroCoverTitleRef" class="buttery-hero__cover-title">GIFTS OF OUR SOIL</h2>
                </div>
            </div>
        </section>

        <section class="buttery-intro" aria-label="About our buttery">
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
            <p data-animate="fade-up">
                Our days are shaped by fragrant citrus, freshly gathered almonds, and vibrant green pistachios. Honoring our land and its natural seasons, we cultivate, transform, and preserve with the same care from one generation to the next. This is BESTPICKLE FARM.
            </p>
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
        </section>

        <section id="citrusfruits" class="buttery-section crates-section" aria-labelledby="jams-title">
            <div class="container">
                <h2 id="jams-title" class="buttery-section__title" data-animate="fade-up">CITRUS GROVES</h2>
                <div class="creation-savoury__details" data-animate="fade-up" data-animate-delay="100">
                    <p>
                        Fragrant, sun-ripened, and bursting with juice, Sicilian citrus is the heart of BESTPICKLE FARM. We cultivate blonde Navel oranges, deep red Moro blood oranges, and prized Siracusa Femminello lemons. Each variety brings its own season, character, and story. We tend our trees with quiet respect, harvesting only at peak ripeness in step with nature and generations of local tradition—because true Sicilian citrus needs nothing more than sun, time, and care.
                    </p>
                    <h6 class="text-medium">SUPPLIED IN 10 KG CRATES / BOXES</h6>
                </div>
                <div class="creation-table" data-animate="fade-up">
                    <div class="buttery-mono__table" role="table" aria-label="Mono Pack product details">
                        <div class="buttery-mono__row buttery-mono__row--head" role="row">
                            <span role="columnheader">Product</span>
                            <span role="columnheader">Availability</span>
                        </div>
                        <div
                            v-for="item in monoPackProducts"
                            :key="item.product"
                            class="buttery-mono__row"
                            role="row"
                        >
                            <span role="cell">{{ item.product }}</span>
                            <span role="cell">{{ item.availability}}</span>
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
                    v-for="image in creationGallery"
                    :key="image.src"
                    class="photo-slider__slide"
                >
                    <img
                        :src="image.src"
                        :srcset="getCreationPhotoSrcSet(image.src)"
                        :sizes="creationPhotoSizes"
                        :alt="image.alt"
                        class="photo-slider__img"
                        draggable="false"
                        loading="lazy"
                    />
                </figure>
            </div>
        </section>

        <section id="driedfruits" class="buttery-section vacuum-section" aria-labelledby="jams-title">
            <div class="container">
                <h2 id="jams-title" class="buttery-section__title" data-animate="fade-up">ALMONDS & PISTACHIOS</h2>
                <div class="creation-savoury__details" data-animate="fade-up" data-animate-delay="100">
                    <p>
                        Our dried nut harvest centers on Sicilian almonds and pistachios. Among our almonds, we cultivate the prized Tuono variety—sweet, aromatic, and versatile, capturing the true character of Sicily. Grown in mineral-rich volcanic soils, our pistachios are harvested in harmony with the natural cycle of the tree to preserve their vibrant color and rich flavor.
                    </p>
                    <h6 class="text-medium">SEALED IN VACUUM FOR YEAR-ROUND FRESHNESS</h6>
                </div>
                <div class="creation-table " data-animate="fade-up">
                    <div class="buttery-mono__table" role="table" aria-label="Mono Pack product details">
                        <div class="buttery-mono__row buttery-mono__row--head" role="row">
                            <span role="columnheader">Product</span>
                            <span role="columnheader">Weight</span>
                            <span role="columnheader">PCS X CTN</span>
                        </div>
                        <div
                            v-for="item in vacuumProducts"
                            :key="item.product"
                            class="buttery-mono__row"
                            role="row"
                        >
                            <span role="cell">{{ item.product }}</span>
                            <span role="cell">{{ item.weight}}</span>
                            <span role="cell">{{ item.pcsXctn}}</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        
        <section class="photo-slider vacuum-slider" data-header-light data-animate="fade-in">
            <p class="visually-hidden">Use the left and right arrow keys to browse the photos.</p>
            <div
                ref="photoTrackSecondRef"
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
                    v-for="image in creationGallerySecond"
                    :key="image.src"
                    class="photo-slider__slide"
                >
                    <img
                        :src="image.src"
                        :srcset="getCreationPhotoSrcSet(image.src)"
                        :sizes="creationPhotoSizes"
                        :alt="image.alt"
                        class="photo-slider__img"
                        draggable="false"
                        loading="lazy"
                    />
                </figure>
            </div>
        </section>

        <nav
            class="buttery-category-nav"
            :class="{ 'is-visible': isProductNavVisible }"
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
        </nav>
    </main>
</template>
