<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useCursorLabel } from '~/composables/useCursorLabel'
import { getFruitMotifMarkup, type FruitMotifKey } from '~/utils/fruitMotifs'

gsap.registerPlugin(ScrollTrigger)

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const aboutHeroImage = '/images/aivGNKlQnVZVERR7_chisiamo_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1440_w_2400.webp'
const aboutHeroSrcSet = [640, 960, 1280, 1600]
    .map(width => `${aboutHeroImage.replace(/\.webp$/, `-${width}.webp`)} ${width}w`)
    .join(', ')

useHead({
    title: 'About | BESTPICKLE FARM',
    link: [
        {
            rel: 'preload',
            href: aboutHeroImage.replace(/\.webp$/, '-640.webp'),
            imagesrcset: aboutHeroSrcSet,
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
    { product: 'Navel Oranges for Fresh Consumption', availability: 'November 20 — January 15'},
    { product: 'Navel Oranges for Juicing', availability: 'November 20 — January 15'},
    { product: 'Moro Oranges for Fresh Consumption', availability: 'January 15 — February 28'},
    { product: 'Moro Oranges for Juicing', availability: 'January 15 — February 28'},
    { product: 'Siracusa Femminello Lemon for Fresh Consumption', availability: 'November 15 — April 15'},
    { product: 'Late Ciaculli Mandarin for Fresh Consumption', availability: 'January 15 — February 28'},
    { product: 'Pomegranate var. Wonderful and var. Dente di Cavallo', availability: 'October 01 — November 31'},
]

const vacuumProducts = [
    { product: 'Shelled Almonds', weight: '500g', pcsXctn: '12'},
    { product: 'Shelled Pistachios', weight: '500g', pcsXctn: '12'},
    { product: 'Shelled Almonds', weight: '1kg', pcsXctn: '8'},
    { product: 'Shelled Pistachios', weight: '1kg', pcsXctn: '8'},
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
        src: '/images/aiwEEalQnVZVESdk_limoni_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1440_w_2400.webp',
        alt: 'Harvested citrus fruits ready for sorting',
    },
]

const creationGallerySecond = [
    {
        src: '/images/GJcS5EfIPn_hXgmJ_piantaagrumi_result.auto_format_2Ccompress_w_2400.webp',
        alt: 'Blossoms growing on a citrus tree',
    },
    {
        src: '/images/aivBdalQnVZVERGJ_arance_result.auto_format_2Ccompress_w_2400.webp',
        alt: 'Fresh Sicilian oranges on the tree',
    },
    {
        src: '/images/aiwEEalQnVZVESdk_limoni_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1440_w_2400.webp',
        alt: 'Harvested citrus fruits ready for sorting',
    },
]
type CreationCategory = 'citrusfruits' | 'driedfruits'

const categories: Array<{ id: CreationCategory; label: string }> = [
    { id: 'citrusfruits', label: 'Jams' },
    { id: 'driedfruits', label: 'Creams' },
]

const mainRef = ref<HTMLElement | null>(null)
const heroRef = ref<HTMLElement | null>(null)
const heroStageRef = ref<HTMLElement | null>(null)
const heroTitleRef = ref<HTMLElement | null>(null)
const heroCoverRef = ref<HTMLElement | null>(null)
const heroCoverTitleRef = ref<HTMLElement | null>(null)
const pauseRef = ref<HTMLElement | null>(null)
const visionBoxRef = ref<HTMLElement | null>(null)
const visionFrontRef = ref<HTMLElement | null>(null)
const closingBoxRef = ref<HTMLElement | null>(null)
const closingMediaRef = ref<HTMLElement | null>(null)
const activeCategory = ref<CreationCategory>('citrusfruits')
const isProductNavVisible = ref(false)
let lenis: Lenis | null = null
let aboutMatchMedia: ReturnType<typeof gsap.matchMedia> | null = null
let scrollFrame = 0

const pauseTitle = 'MORE THAN A BRAND,\nA FAMILY PLEDGE ROOTED \nIN THE LAND'
const pauseFruits: Array<{ name: string; motif: FruitMotifKey; scale: number }> = [
    { name: 'pear', motif: 'pear', scale: 0.5 },
    { name: 'eggplant', motif: 'eggplant', scale: 0.28 },
    { name: 'blackberry', motif: 'mulberry', scale: 0.5 },
    { name: 'tomato', motif: 'tomato', scale: 1.67 },
]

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
        coverTitle.style.opacity = '1'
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

function scheduleScrollUpdate() {
    if (scrollFrame) return
    scrollFrame = requestAnimationFrame(() => {
        updateProductNavigation()
        scrollFrame = 0
    })
}

function setupAboutAnimations() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const pause = pauseRef.value
    const visionBox = visionBoxRef.value
    const visionFront = visionFrontRef.value
    const closingBox = closingBoxRef.value
    const closingMedia = closingMediaRef.value
    aboutMatchMedia = gsap.matchMedia()

    const addParallax = () => {
        if (visionBox && visionFront) {
            gsap.fromTo(visionFront, { yPercent: 3 }, {
                yPercent: -14,
                ease: 'none',
                scrollTrigger: {
                    trigger: visionBox,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                    invalidateOnRefresh: true,
                },
            })
        }

        if (closingBox && closingMedia) {
            gsap.fromTo(closingMedia, { yPercent: -10 }, {
                yPercent: 10,
                ease: 'none',
                scrollTrigger: {
                    trigger: closingBox,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                    invalidateOnRefresh: true,
                },
            })
        }
    }

    aboutMatchMedia.add('(min-width: 481px)', () => {
        if (pause) {
            const stage = pause.querySelector<HTMLElement>('.about-pause__stage')
            const title = pause.querySelector<HTMLElement>('.about-pause__title')
            const fruits = gsap.utils.toArray<HTMLElement>('.about-pause__fruit', pause)

            if (stage && fruits.length) {
                const timeline = gsap.timeline({
                    defaults: { ease: 'none', duration: 1 },
                    scrollTrigger: {
                        trigger: pause,
                        start: 'top top',
                        end: () => `+=${1.5 * window.innerHeight}`,
                        scrub: true,
                        pin: stage,
                        pinSpacing: false,
                        invalidateOnRefresh: true,
                    },
                })

                fruits.forEach((fruit) => {
                    const scale = Number(fruit.dataset.pauseScale || 1)
                    timeline.fromTo(fruit, {
                        x: () => stage.clientWidth / 2 - (fruit.offsetLeft + fruit.offsetWidth / 2),
                        y: () => stage.clientHeight / 2 - (fruit.offsetTop + fruit.offsetHeight / 2),
                        scale,
                    }, { x: 0, y: 0, scale: 1 }, 0)
                })

                if (title) {
                    timeline.fromTo(title, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.5)
                }
            }
        }

        addParallax()
    })

    aboutMatchMedia.add('(max-width: 480px)', addParallax)
    ScrollTrigger.refresh()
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
        lenis.on('scroll', ScrollTrigger.update)
    }
    setupAboutAnimations()
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true })
    window.addEventListener('resize', scheduleScrollUpdate)
    window.addEventListener('resize', initPhotoSlider)
    photoSliderInitTimer = setTimeout(initPhotoSlider, 100)
    scheduleScrollUpdate()
})

onBeforeUnmount(() => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame)
    if (photoSliderInitTimer) clearTimeout(photoSliderInitTimer)
    cancelAnimationFrame(photoDrag.raf)
    aboutMatchMedia?.revert()
    aboutMatchMedia = null
    lenis?.destroy()
    lenis = null
    window.removeEventListener('scroll', scheduleScrollUpdate)
    window.removeEventListener('resize', scheduleScrollUpdate)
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
    <main ref="mainRef" class="creation-page about-page">
        <section ref="heroRef" class="buttery-hero" aria-labelledby="buttery-title">
            <div ref="heroStageRef" class="buttery-hero__stage">
                <div class="buttery-hero__head container">
                    <h1 id="buttery-title" ref="heroTitleRef" class="buttery-hero__title">About us</h1>
                </div>
                <div ref="heroCoverRef" class="buttery-hero__cover">
                    <div class="buttery-hero__cover-media">
                        <img
                            class="buttery-hero__image"
                            :src="aboutHeroImage"
                            :srcset="aboutHeroSrcSet"
                            sizes="100vw"
                            alt="A Sicilian farm and food creation business"
                            fetchpriority="high"
                            decoding="async"
                        />
                    </div>
                    <h2 ref="heroCoverTitleRef" class="buttery-hero__cover-title">ROOTED IN SICILY SINCE 1968</h2>
                </div>
            </div>
        </section>

        <section class="about-intro" aria-label="Our story">
            <div class="container">
                <div class="grid-12">
                    <div class="about-intro__inner">
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                        <div class="about-intro__text" data-animate="fade-up">
                            <p>
                                Our story begins in Floridia, near Syracuse, just a short distance from town, where our grandfather bought his first citrus grove back in 1968. He saw in those trees a lasting legacy of fragrance and flavor—a family story carried across generations to the present day.
                            </p>
                            <p>
                                Today, that heritage is in our hands, guarded with the same care as always. We tend each tree by hand to bring in the finest fruit, moving with nature’s seasons and honoring the soil that sustains us.
                            </p>
                        </div>
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                    </div>
                </div>
            </div>
        </section>

        <section ref="pauseRef" class="about-pause" aria-label="Our promise">
            <div class="about-pause__stage">
                <p class="about-pause__title">{{ pauseTitle }}</p>
                <div
                    v-for="fruit in pauseFruits"
                    :key="fruit.name"
                    :class="['about-pause__fruit', `about-pause__fruit--${fruit.name}`]"
                    :data-pause-scale="fruit.scale"
                    aria-hidden="true"
                    v-html="getFruitMotifMarkup(fruit.motif)"
                ></div>
            </div>
        </section>

        <section class="about-intro about-intro--second" aria-label="Our farm today">
            <div class="container">
                <div class="grid-12">
                    <div class="about-intro__inner">
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                        <div class="about-intro__text" data-animate="fade-up">
                            <p>
                                Since 2015, a specialized next generation in Agriculture and Food Technology has led our shift to organic farming. We introduced automated water-saving irrigation, pistachio and almond groves, solar energy autonomy, and an on-site processing lab. From our own raw ingredients, we craft jams, preserves, savory pestos, pasta sauces, and sweet spreads with the same handcrafted care as the early days.
                            </p>
                        </div>
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                    </div>
                </div>
            </div>
        </section>

        <section class="vision" aria-label="Our vision">
            <div class="container">
                <div class="grid-12">
                    <div class="vision__inner">
                        <div ref="visionBoxRef" class="vision__box">
                            <h2 id="vision-title" class="vision__title" data-animate="fade-up">MISSION</h2>
                            <div ref="visionFrontRef" class="vision__front" aria-hidden="true">
                                <img
                                    class="vision__front-img"
                                    src="/images/aivdLKlQnVZVER_r_sebastiano_result.auto_format_2Ccompress_w_2400.jpg"
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                            <p class="vision__subtitle" data-animate="fade-up" data-animate-delay="100">Preserving pure flavor,<br />from our groves to your table.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section class="about-intro about-intro--third" aria-label="Our values">
            <div class="container">
                <div class="grid-12">
                    <div class="about-intro__inner">
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                        <div class="about-intro__text" data-animate="fade-up">
                            <p>
                                We protect the true flavor of our harvest through slow, unhurried, artisanal craft that follows nature’s pace and captures the character of our land. From raw ingredients to every sealed jar, we stand behind an authentic, high-standard product.
                            </p>
                        </div>
                        <div class="about-intro__rhombus" aria-hidden="true"></div>
                    </div>
                </div>
            </div>
        </section>

        <section class="about-closing" aria-label="Our products">
            <div class="container">
                <div class="grid-12">
                    <div class="about-closing__inner">
                        <div ref="closingBoxRef" class="about-closing__box" data-animate="fade-in">
                            <div ref="closingMediaRef" class="about-closing__media">
                                <img
                                    src="/images/aivfU6lQnVZVESDc_barattolisalati2_result.auto_format_2Ccompress_w_2400.webp"
                                    alt="BESTPICKLE FARM jars"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </main>
</template>
