<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)

const expertiseHeroImage = '/images/aiq0MqlQnVZVENrK_experience_result.auto_format_2Ccompress_rect_0_2C0_2C1920_2C1440_w_2400-1920.webp'
const expertiseHeroSrcSet = `${expertiseHeroImage.replace(/-1920\.webp$/, '-960.webp')} 960w, ${expertiseHeroImage.replace(/-1920\.webp$/, '-1280.webp')} 1280w, ${expertiseHeroImage} 1920w`
const expertiseCardSizes = '(max-width: 1100px) 100vw, 30vw'

function getExpertiseCardSrcSet(src: string, originalWidth: number) {
    return `${src.replace(/\.webp$/, '-960.webp')} 960w, ${src.replace(/\.webp$/, '-1280.webp')} 1280w, ${src} ${originalWidth}w`
}

useHead({
    title: 'Expertise | BESTPICKLE FARM',
    link: [
        {
            rel: 'preload',
            href: expertiseHeroImage.replace(/-1920\.webp$/, '-960.webp'),
            imagesrcset: expertiseHeroSrcSet,
            imagesizes: '100vw',
            as: 'image',
            type: 'image/webp',
            fetchpriority: 'high',
        },
    ],
})

const heroRef = ref<HTMLElement | null>(null)
const heroStageRef = ref<HTMLElement | null>(null)
const heroTitleRef = ref<HTMLElement | null>(null)
const heroCoverRef = ref<HTMLElement | null>(null)
const heroCoverTitleRef = ref<HTMLElement | null>(null)
const expertiseCardsRef = ref<HTMLElement | null>(null)
let lenis: Lenis | null = null
let expertiseMedia: ReturnType<typeof gsap.matchMedia> | null = null
let scrollFrame = 0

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

    const progress = Math.min(Math.max(-hero.getBoundingClientRect().top / (stage.clientHeight * 1.2), 0), 1)
    const coverProgress = Math.min(progress / 0.72, 1)
    const isMobile = window.innerWidth <= 767
    const isTablet = window.innerWidth > 767 && window.innerWidth <= 1024
    const sideGap = isMobile ? 20 : Math.max(30, Math.min(40, window.innerWidth * 0.02))
    const headingBottom = title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top
    const headingGap = isMobile ? 24 : isTablet ? 32 : 48
    const startTop = headingBottom + headingGap
    const width = stage.clientWidth - sideGap * 2
    const aspectRatio = isMobile ? 0.86 : isTablet ? 2.76 : 1920 / 1404
    const startHeight = Math.max(width / aspectRatio, stage.clientHeight - startTop)

    cover.style.top = `${startTop * (1 - coverProgress)}px`
    cover.style.borderRadius = `${15 * (1 - coverProgress)}px`
    cover.style.left = `${sideGap * (1 - coverProgress)}px`
    cover.style.width = `${width + sideGap * 2 * coverProgress}px`
    cover.style.height = `${startHeight + (stage.clientHeight - startHeight) * coverProgress}px`
    title.style.opacity = `${1 - coverProgress}`

    const textProgress = Math.min(Math.max((progress - 0.72) / 0.28, 0), 1)
    coverTitle.style.opacity = `${textProgress}`
    coverTitle.style.transform = `translate(-50%, calc(-50% + ${(1 - textProgress) * 24}px))`
}

function setupExpertiseAnimations() {
    const section = expertiseCardsRef.value
    const proposals = section?.closest<HTMLElement>('.expertise-proposals')
    if (!section || !proposals || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const cards = gsap.utils.toArray<HTMLElement>('.expertise-card--stack', section)
    if (cards.length < 2) return

    expertiseMedia = gsap.matchMedia(proposals)
    expertiseMedia.add('(min-width: 481px)', () => {
        const stage = section.querySelector<HTMLElement>('.expertise-cards__stage')
        if (!stage) return

        const stackOffset = () => {
            const cardHeight = cards[0].offsetHeight || 1
            return ((window.innerHeight + cardHeight) / 2 / cardHeight) * 100 + 2
        }

        cards.forEach((card, index) => {
            gsap.set(card, {
                zIndex: cards.length - index,
                yPercent: index === 0 ? 0 : stackOffset(),
                autoAlpha: index <= 1 ? 1 : 0,
                scale: 1,
                rotation: 0,
                rotationX: 0,
                xPercent: 0,
                '--card-shade': 0,
            })
        })

        const imageFor = (card: HTMLElement) => card.querySelector<HTMLElement>('.expertise-card__media img')
        const firstImage = imageFor(cards[0])
        if (firstImage) {
            gsap.fromTo(firstImage, { yPercent: -10 }, {
                yPercent: 0,
                ease: 'none',
                scrollTrigger: {
                    trigger: section,
                    start: 'top bottom',
                    end: 'top top',
                    scrub: true,
                },
            })
        }

        const timeline = gsap.timeline({
            defaults: { ease: 'none', duration: 1 },
            scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => `+=${(cards.length - 1) * window.innerHeight}`,
                scrub: true,
                pin: stage,
                pinSpacing: false,
                invalidateOnRefresh: true,
            },
        })

        cards.slice(0, -1).forEach((card, index) => {
            const incomingCard = cards[index + 1]
            const incomingImage = imageFor(incomingCard)

            timeline
                .set(incomingCard, { zIndex: cards.length + index + 1 }, index)
                .set(incomingCard, { autoAlpha: 1 }, index)
                .fromTo(incomingCard, { yPercent: stackOffset }, { yPercent: 0 }, index)
                .to(card, {
                    scale: 0.85,
                    rotation: -3.8,
                    rotationX: 8,
                    xPercent: -0.8,
                    yPercent: 0,
                    '--card-shade': 0.26,
                }, index)

            if (incomingImage) {
                timeline.fromTo(incomingImage, { yPercent: -10 }, { yPercent: 0 }, index)
            }
        })
    })

    expertiseMedia.add('(min-width: 1025px)', () => {
        const leftLabel = proposals.querySelector<HTMLElement>('.expertise-proposals__side--left')
        const rightLabel = proposals.querySelector<HTMLElement>('.expertise-proposals__side--right')

        if (leftLabel) {
            gsap.fromTo(leftLabel, { y: -110 }, {
                y: 110,
                ease: 'none',
                scrollTrigger: {
                    trigger: proposals,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                },
            })
        }

        if (rightLabel) {
            gsap.fromTo(rightLabel, { y: 0 }, {
                y: -110,
                ease: 'none',
                scrollTrigger: {
                    trigger: proposals,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                },
            })
        }
    })
}

function updateScrollAnimations() {
    updateHeroAnimation()
    scrollFrame = 0
}

function scheduleScrollUpdate() {
    if (scrollFrame) return
    scrollFrame = requestAnimationFrame(updateScrollAnimations)
}

onMounted(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lenis = new Lenis({ autoRaf: true })
        lenis.on('scroll', ScrollTrigger.update)
    }
    setupExpertiseAnimations()
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true })
    window.addEventListener('resize', scheduleScrollUpdate)
    updateScrollAnimations()
})

onBeforeUnmount(() => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame)
    expertiseMedia?.revert()
    expertiseMedia = null
    lenis?.destroy()
    lenis = null
    window.removeEventListener('scroll', scheduleScrollUpdate)
    window.removeEventListener('resize', scheduleScrollUpdate)
})
</script>

<template>
    <main class="creation-page expertise-page">
        <section ref="heroRef" class="buttery-hero" aria-labelledby="buttery-title">
            <div ref="heroStageRef" class="buttery-hero__stage">
                <div class="buttery-hero__head container">
                    <h1 id="buttery-title" ref="heroTitleRef" class="buttery-hero__title">Expertise</h1>
                </div>
                <div ref="heroCoverRef" class="buttery-hero__cover">
                    <div class="buttery-hero__cover-media">
                        <img
                            class="buttery-hero__image"
                            :src="expertiseHeroImage"
                            :srcset="expertiseHeroSrcSet"
                            sizes="100vw"
                            alt="An expertise of places and flavours in Sicily"
                            fetchpriority="high"
                            decoding="async"
                        />
                    </div>
                    <h2 ref="heroCoverTitleRef" class="buttery-hero__cover-title">
                        MORNING TASTES OF SICILY
                    </h2>
                </div>
            </div>
        </section>

        <section class="buttery-intro" aria-label="About our expertises">
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
            <p data-animate="fade-up">
                To appreciate the true flavor of a fresh Sicilian orange or a slow-cooked marmalade, you have to step onto the land where it begins. Walk through our citrus groves not as a spectator, but as a guest of the harvest. Amidst the scent of white blossoms and branches heavy with golden fruit, we have shaped expertises for those who value authenticity, peaceful nature, and the simple pleasure of gathering around the table.
            </p>
            <div class="buttery-intro__rhombus" aria-hidden="true"></div>
        </section>

        <section class="expertise-proposals" aria-label="Our expertises">
            <header class="expertise-proposals__head container">
                <p class="expertise-proposals__label expertise-proposals__label--left expertise-proposals__side--left">
                    PICKING<br />&amp; Tasting
                </p>
                <h2 class="expertise-proposals__title" data-animate="fade-up">
                    <span>EXPERIENCE</span>
                    <span>THE</span>
                    <span>GROVE</span>
                </h2>
                <p class="expertise-proposals__label expertise-proposals__label--right expertise-proposals__side--right">
                    TASTES<br />&amp; PAIRINGS
                </p>
            </header>

            <div ref="expertiseCardsRef" class="expertise-cards" aria-label="Expertise cards">
                <div class="expertise-cards__stage">
                    <div class="expertise-cards__stack">
                        <article class="expertise-card expertise-card--stack">
                            <div class="expertise-card__media">
                                <img
                                    src="/images/ripe-yellow-quince-grungy-grey-wall-side-view_176474-5059-960.webp"
                                    srcset="/images/ripe-yellow-quince-grungy-grey-wall-side-view_176474-5059-960.webp 960w, /images/ripe-yellow-quince-grungy-grey-wall-side-view_176474-5059-1280.webp 1280w, /images/ripe-yellow-quince-grungy-grey-wall-side-view_176474-5059.webp 1467w"
                                    :sizes="expertiseCardSizes"
                                    alt="Oranges ready to be picked from the tree"
                                />
                            </div>
                            <div class="expertise-card__body">
                                <p class="expertise-card__number">01.</p>
                                <div class="expertise-card__row expertise-card__row--title">
                                    <h3 class="expertise-card__title">ORCHARD PICKING PATH<br />(TAKE HOME)</h3>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">Duration</p>
                                        <p class="expertise-card__text">90 minutes</p>
                                    </div>
                                </div>
                                <div class="expertise-card__row expertise-card__row--details">
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">The Expertise</p>
                                        <p class="expertise-card__text">Take a woven basket and pick fresh citrus straight from the branches to bring home, while learning how to spot peak ripeness on the tree.</p>
                                    </div>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">What’s included</p>
                                        <p class="expertise-card__text">Guided stroll through the citrus rows, plus insights into our varieties and organic growing methods.</p>
                                    </div>
                                </div>
                            </div>
                        </article>

                        <article class="expertise-card expertise-card--stack">
                            <div class="expertise-card__media">
                                <img
                                    src="/images/aiu8IalQnVZVEQ9V_vasetto_result.auto_format_2Ccompress_w_2400-960.webp"
                                    srcset="/images/aiu8IalQnVZVEQ9V_vasetto_result.auto_format_2Ccompress_w_2400-960.webp 960w, /images/aiu8IalQnVZVEQ9V_vasetto_result.auto_format_2Ccompress_w_2400-1280.webp 1280w, /images/aiu8IalQnVZVEQ9V_vasetto_result.auto_format_2Ccompress_w_2400.webp 1333w"
                                    :sizes="expertiseCardSizes"
                                    alt="Making citrus marmalade in a hands-on flavour workshop"
                                />
                            </div>
                            <div class="expertise-card__body">
                                <p class="expertise-card__number">02.</p>
                                <div class="expertise-card__row expertise-card__row--title">
                                    <h3 class="expertise-card__title">ARTISAN PRESERVING LAB<br />(HARVEST TO JAR)</h3>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">Duration</p>
                                        <p class="expertise-card__text">90 minutes</p>
                                    </div>
                                </div>
                                <div class="expertise-card__row expertise-card__row--details">
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">The Expertise</p>
                                        <p class="expertise-card__text">Each guest crafts their own personalized jar, finished with a hand-written label to bring home and keep on their own buttery shelf.</p>
                                    </div>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">What’s included</p>
                                        <p class="expertise-card__text">Guided hands-on session where our team shares the craft behind classic citrus marmalade or Mediterranean pesto.</p>
                                    </div>
                                </div>
                            </div>
                        </article>

                        <article class="expertise-card expertise-card--stack">
                            <div class="expertise-card__media">
                                <img
                                    src="/images/aiu8IqlQnVZVEQ9X_fiore_result.auto_format_2Ccompress_w_2400-960.webp"
                                    srcset="/images/aiu8IqlQnVZVEQ9X_fiore_result.auto_format_2Ccompress_w_2400-960.webp 960w, /images/aiu8IqlQnVZVEQ9X_fiore_result.auto_format_2Ccompress_w_2400-1280.webp 1280w, /images/aiu8IqlQnVZVEQ9X_fiore_result.auto_format_2Ccompress_w_2400.webp 1500w"
                                    :sizes="expertiseCardSizes"
                                    alt="An orange blossom in the citrus grove"
                                />
                            </div>
                            <div class="expertise-card__body">
                                <p class="expertise-card__number">03.</p>
                                <div class="expertise-card__row expertise-card__row--title">
                                    <h3 class="expertise-card__title">BLOSSOM & TASTE<br />(FARM TABLE)</h3>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">Duration</p>
                                        <p class="expertise-card__text">90 minutes</p>
                                    </div>
                                </div>
                                <div class="expertise-card__row expertise-card__row--details">
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">The Expertise</p>
                                        <p class="expertise-card__text">A multi-sensory tasting journey set beneath the shade of our trees or inside our dedicated tasting room.</p>
                                    </div>
                                    <div class="expertise-card__cell">
                                        <p class="expertise-card__label">What’s included</p>
                                        <p class="expertise-card__text">Bruschetta and local cheeses paired with our small-batch jams, fresh seasonal juices, and local wines.</p>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div>
                </div>
            </div>
        </section>
    </main>
</template>
